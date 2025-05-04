/**
 * Routes for test results functionality - used by analysts to submit test results
 */
import { Express, Request, Response } from 'express';
import { z } from 'zod';
import { storage } from './storage';
import { isAuthenticated, isAnalyst } from './middleware';
import { db } from './db-sqlite';
import { testAssignments, testResults } from '../shared/schema';
import { eq, and } from 'drizzle-orm';

export function registerTestResultsRoutes(app: Express) {
  // Get all test results
  app.get('/api/test-results', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const results = await storage.listTestResults();
      
      // Enhance results with additional information
      const enhancedResults = await Promise.all(
        results.map(async (result) => {
          let assignment;
          let completedBy;
          let verifiedBy;
          
          try {
            assignment = await storage.getTestAssignment(result.testAssignmentId);
            
            if (result.completedBy) {
              completedBy = await storage.getUser(result.completedBy);
            }
            
            if (result.verifiedBy) {
              verifiedBy = await storage.getUser(result.verifiedBy);
            }
          } catch (err) {
            console.warn('Error fetching related data for test result:', err);
          }
          
          return {
            ...result,
            assignmentDetails: assignment || {},
            completedByName: completedBy?.fullName || 'N/A',
            verifiedByName: verifiedBy?.fullName || 'N/A'
          };
        })
      );
      
      res.json({ success: true, data: enhancedResults });
    } catch (error) {
      console.error('Error getting test results:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to get test results', 
        error: error.message 
      });
    }
  });

  // Get test result by ID
  app.get('/api/test-results/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const result = await storage.getTestResult(id);
      
      if (!result) {
        return res.status(404).json({ success: false, message: 'Test result not found' });
      }
      
      // Get related data
      const assignment = await storage.getTestAssignment(result.testAssignmentId);
      let completedBy;
      let verifiedBy;
      
      if (result.completedBy) {
        completedBy = await storage.getUser(result.completedBy);
      }
      
      if (result.verifiedBy) {
        verifiedBy = await storage.getUser(result.verifiedBy);
      }
      
      const enhancedResult = {
        ...result,
        assignment,
        completedBy,
        verifiedBy
      };
      
      res.json({ success: true, data: enhancedResult });
    } catch (error) {
      console.error('Error getting test result:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to get test result', 
        error: error.message 
      });
    }
  });

  // Get results for a specific test assignment
  app.get('/api/test-assignments/:assignmentId/results', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const assignmentId = parseInt(req.params.assignmentId);
      const results = await storage.getResultsByAssignment(assignmentId);
      
      // Check if the assignment exists
      const assignment = await storage.getTestAssignment(assignmentId);
      if (!assignment) {
        return res.status(404).json({ success: false, message: 'Test assignment not found' });
      }
      
      res.json({ success: true, data: results });
    } catch (error) {
      console.error('Error getting assignment results:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to get assignment results', 
        error: error.message 
      });
    }
  });

  // Create new test result
  app.post('/api/test-results', isAuthenticated, isAnalyst, async (req: Request, res: Response) => {
    try {
      const resultSchema = z.object({
        testAssignmentId: z.number(),
        resultValue: z.number().optional(),
        unit: z.string().optional(),
        observations: z.string().optional(),
        meetsCriteria: z.boolean().optional()
      });
      
      const validatedData = resultSchema.parse(req.body);
      
      // Check if assignment exists
      const assignment = await storage.getTestAssignment(validatedData.testAssignmentId);
      if (!assignment) {
        return res.status(404).json({ success: false, message: 'Test assignment not found' });
      }
      
      // Check if user is assigned to this test
      if (assignment.assignedTo !== req.user?.id) {
        return res.status(403).json({ 
          success: false, 
          message: 'You are not assigned to this test' 
        });
      }
      
      // Create the result
      const result = await storage.createTestResult({
        ...validatedData,
        completedBy: req.user?.id,
        completedAt: new Date()
      });
      
      // Update assignment status
      await storage.updateTestAssignment(assignment.id, { status: 'completed' });
      
      // Check if all assignments for this test request are completed
      const testRequest = await storage.getTestRequest(assignment.testRequestId);
      const allAssignments = await db.select().from(testAssignments)
        .where(eq(testAssignments.testRequestId, assignment.testRequestId));
      
      const allCompleted = allAssignments.every(a => a.status === 'completed');
      
      if (allCompleted && testRequest) {
        await storage.updateTestRequest(testRequest.id, { 
          status: 'completed', 
          completion_date: new Date()
        });
      }
      
      res.status(201).json({ success: true, data: result });
    } catch (error) {
      console.error('Error creating test result:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ success: false, message: 'Invalid input', errors: error.errors });
      }
      res.status(500).json({ 
        success: false, 
        message: 'Failed to create test result', 
        error: error.message 
      });
    }
  });

  // Update test result
  app.put('/api/test-results/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const result = await storage.getTestResult(id);
      
      if (!result) {
        return res.status(404).json({ success: false, message: 'Test result not found' });
      }
      
      // Get assignment to check permissions
      const assignment = await storage.getTestAssignment(result.testAssignmentId);
      
      // Only the analyst who completed the result or a team leader can update it
      if (result.completedBy !== req.user?.id && req.user?.role !== 'team_leader') {
        return res.status(403).json({ 
          success: false, 
          message: 'Not authorized to update this result' 
        });
      }
      
      const resultSchema = z.object({
        resultValue: z.number().optional(),
        unit: z.string().optional(),
        observations: z.string().optional(),
        meetsCriteria: z.boolean().optional()
      });
      
      const validatedData = resultSchema.parse(req.body);
      
      // Update the result
      const updatedResult = await storage.updateTestResult(id, validatedData);
      
      res.json({ success: true, data: updatedResult });
    } catch (error) {
      console.error('Error updating test result:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ success: false, message: 'Invalid input', errors: error.errors });
      }
      res.status(500).json({ 
        success: false, 
        message: 'Failed to update test result', 
        error: error.message 
      });
    }
  });

  // Verify test result (Team leader only)
  app.put('/api/test-results/:id/verify', isAuthenticated, async (req: Request, res: Response) => {
    try {
      if (req.user?.role !== 'team_leader') {
        return res.status(403).json({ 
          success: false, 
          message: 'Only team leaders can verify results' 
        });
      }
      
      const id = parseInt(req.params.id);
      const result = await storage.getTestResult(id);
      
      if (!result) {
        return res.status(404).json({ success: false, message: 'Test result not found' });
      }
      
      // Update verification status
      const updatedResult = await storage.updateTestResult(id, {
        verifiedBy: req.user.id,
        verifiedAt: new Date()
      });
      
      res.json({ success: true, data: updatedResult });
    } catch (error) {
      console.error('Error verifying test result:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to verify test result', 
        error: error.message 
      });
    }
  });

  // Get pending results that need verification (for team leaders)
  app.get('/api/test-results/pending-verification', isAuthenticated, async (req: Request, res: Response) => {
    try {
      if (req.user?.role !== 'team_leader') {
        return res.status(403).json({ 
          success: false, 
          message: 'Only team leaders can access pending verifications' 
        });
      }
      
      // Get all results that have been completed but not verified
      const pendingResults = await db.select().from(testResults)
        .where(and(
          testResults.completedBy.isNotNull(),
          testResults.verifiedBy.isNull()
        ));
      
      // Enhance results with additional information
      const enhancedResults = await Promise.all(
        pendingResults.map(async (result) => {
          let assignment;
          let completedBy;
          
          try {
            assignment = await storage.getTestAssignment(result.testAssignmentId);
            
            if (result.completedBy) {
              completedBy = await storage.getUser(result.completedBy);
            }
          } catch (err) {
            console.warn('Error fetching related data for pending result:', err);
          }
          
          return {
            ...result,
            assignmentDetails: assignment || {},
            completedByName: completedBy?.fullName || 'N/A'
          };
        })
      );
      
      res.json({ success: true, data: enhancedResults });
    } catch (error) {
      console.error('Error getting pending verifications:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to get pending verifications', 
        error: error.message 
      });
    }
  });
}