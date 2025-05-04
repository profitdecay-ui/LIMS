/**
 * Routes for test assignments functionality - used by team leaders to assign tests
 */
import { Express, Request, Response } from 'express';
import { z } from 'zod';
import { storage } from './storage';
import { isAuthenticated, isTeamLeader } from './middleware';
import { db } from './db-sqlite';
import { testAssignments, testResults } from '../shared/schema';
import { eq, and } from 'drizzle-orm';

export function registerTestAssignmentsRoutes(app: Express) {
  // Get all test assignments
  app.get('/api/test-assignments', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const assignments = await storage.listTestAssignments();
      
      // Enhance assignments with additional information
      const enhancedAssignments = await Promise.all(
        assignments.map(async (assignment) => {
          let testRequest;
          let assignedUser;
          let testMethod;
          
          try {
            testRequest = await storage.getTestRequest(assignment.testRequestId);
            assignedUser = await storage.getUser(assignment.assignedTo);
            testMethod = await storage.getTestMethod(assignment.testMethodId);
          } catch (err) {
            console.warn('Error fetching related data for assignment:', err);
          }
          
          return {
            ...assignment,
            testRequestCode: testRequest?.code || 'Unknown',
            testRequestName: testRequest?.name || 'Unknown',
            assignedToName: assignedUser?.fullName || 'Unknown',
            testMethodName: testMethod?.name || 'Unknown',
          };
        })
      );
      
      res.json({ success: true, data: enhancedAssignments });
    } catch (error) {
      console.error('Error getting test assignments:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to get test assignments', 
        error: error.message 
      });
    }
  });

  // Get test assignment by ID
  app.get('/api/test-assignments/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const assignment = await storage.getTestAssignment(id);
      
      if (!assignment) {
        return res.status(404).json({ success: false, message: 'Test assignment not found' });
      }
      
      // Get related data
      const testRequest = await storage.getTestRequest(assignment.testRequestId);
      const assignedUser = await storage.getUser(assignment.assignedTo);
      const testMethod = await storage.getTestMethod(assignment.testMethodId);
      
      const enhancedAssignment = {
        ...assignment,
        testRequest,
        assignedUser,
        testMethod
      };
      
      res.json({ success: true, data: enhancedAssignment });
    } catch (error) {
      console.error('Error getting test assignment:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to get test assignment', 
        error: error.message 
      });
    }
  });

  // Get assignments for a specific user
  app.get('/api/users/:userId/assignments', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.userId);
      const assignments = await storage.getAssignmentsByUser(userId);
      
      // Enhance assignments with additional information
      const enhancedAssignments = await Promise.all(
        assignments.map(async (assignment) => {
          let testRequest;
          let testMethod;
          
          try {
            testRequest = await storage.getTestRequest(assignment.testRequestId);
            testMethod = await storage.getTestMethod(assignment.testMethodId);
          } catch (err) {
            console.warn('Error fetching related data for assignment:', err);
          }
          
          return {
            ...assignment,
            testRequestCode: testRequest?.code || 'Unknown',
            testRequestName: testRequest?.name || 'Unknown',
            testMethodName: testMethod?.name || 'Unknown',
          };
        })
      );
      
      res.json({ success: true, data: enhancedAssignments });
    } catch (error) {
      console.error('Error getting user assignments:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to get user assignments', 
        error: error.message 
      });
    }
  });

  // Get today's assignments for the authenticated user
  app.get('/api/my-assignments/today', isAuthenticated, async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const assignments = await storage.getTodayAssignments(req.user.id);
      
      // Enhance assignments with additional information
      const enhancedAssignments = await Promise.all(
        assignments.map(async (assignment) => {
          let testRequest;
          let testMethod;
          
          try {
            testRequest = await storage.getTestRequest(assignment.testRequestId);
            testMethod = await storage.getTestMethod(assignment.testMethodId);
          } catch (err) {
            console.warn('Error fetching related data for assignment:', err);
          }
          
          return {
            ...assignment,
            testRequestCode: testRequest?.code || 'Unknown',
            testRequestName: testRequest?.name || 'Unknown',
            testMethodName: testMethod?.name || 'Unknown',
          };
        })
      );
      
      res.json({ success: true, data: enhancedAssignments });
    } catch (error) {
      console.error('Error getting today\'s assignments:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to get today\'s assignments', 
        error: error.message 
      });
    }
  });

  // Create new test assignment (Team leader only)
  app.post('/api/test-assignments', isAuthenticated, isTeamLeader, async (req: Request, res: Response) => {
    try {
      const assignmentSchema = z.object({
        testRequestId: z.number(),
        testMethodId: z.number(),
        assignedTo: z.number(),
        dueDate: z.string(),
        priority: z.string().default('medium'),
        status: z.string().default('assigned')
      });
      
      const validatedData = assignmentSchema.parse(req.body);
      
      // Check if test request exists
      const testRequest = await storage.getTestRequest(validatedData.testRequestId);
      if (!testRequest) {
        return res.status(404).json({ success: false, message: 'Test request not found' });
      }
      
      // Check if test method exists
      const testMethod = await storage.getTestMethod(validatedData.testMethodId);
      if (!testMethod) {
        return res.status(404).json({ success: false, message: 'Test method not found' });
      }
      
      // Check if assigned user exists
      const assignedUser = await storage.getUser(validatedData.assignedTo);
      if (!assignedUser) {
        return res.status(404).json({ success: false, message: 'Assigned user not found' });
      }
      
      // Create assignment
      const assignment = await storage.createTestAssignment({
        ...validatedData,
        assignmentDate: new Date()
      });
      
      // Update test request status to 'assigned' if it's still 'pending'
      if (testRequest.status === 'pending') {
        await storage.updateTestRequest(testRequest.id, { status: 'assigned' });
      }
      
      res.status(201).json({ success: true, data: assignment });
    } catch (error) {
      console.error('Error creating test assignment:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ success: false, message: 'Invalid input', errors: error.errors });
      }
      res.status(500).json({ 
        success: false, 
        message: 'Failed to create test assignment', 
        error: error.message 
      });
    }
  });

  // Update test assignment by ID
  app.put('/api/test-assignments/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const assignment = await storage.getTestAssignment(id);
      
      if (!assignment) {
        return res.status(404).json({ success: false, message: 'Test assignment not found' });
      }
      
      // Check if current user is team leader or the assigned analyst
      if (req.user?.role !== 'team_leader' && assignment.assignedTo !== req.user?.id) {
        return res.status(403).json({ 
          success: false, 
          message: 'Not authorized to update this assignment' 
        });
      }
      
      const assignmentSchema = z.object({
        testRequestId: z.number().optional(),
        testMethodId: z.number().optional(),
        assignedTo: z.number().optional(),
        dueDate: z.string().optional(),
        priority: z.string().optional(),
        status: z.string().optional()
      });
      
      const validatedData = assignmentSchema.parse(req.body);
      
      // Update assignment
      const updatedAssignment = await storage.updateTestAssignment(id, validatedData);
      
      // If status is changed to 'completed', update test request status
      if (validatedData.status === 'completed' && assignment.status !== 'completed') {
        const testRequest = await storage.getTestRequest(assignment.testRequestId);
        
        // Check if all assignments for this request are completed
        const allAssignments = await db.select().from(testAssignments)
          .where(eq(testAssignments.testRequestId, assignment.testRequestId));
        
        const allCompleted = allAssignments.every(a => 
          a.id === id ? validatedData.status === 'completed' : a.status === 'completed'
        );
        
        if (allCompleted) {
          await storage.updateTestRequest(assignment.testRequestId, { status: 'completed' });
        } else if (testRequest?.status === 'pending') {
          await storage.updateTestRequest(assignment.testRequestId, { status: 'in_progress' });
        }
      }
      
      res.json({ success: true, data: updatedAssignment });
    } catch (error) {
      console.error('Error updating test assignment:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ success: false, message: 'Invalid input', errors: error.errors });
      }
      res.status(500).json({ 
        success: false, 
        message: 'Failed to update test assignment', 
        error: error.message 
      });
    }
  });
  
  // Bulk create assignments for test methods (Team leader only)
  app.post('/api/test-requests/:id/assignments', isAuthenticated, isTeamLeader, async (req: Request, res: Response) => {
    try {
      const testRequestId = parseInt(req.params.id);
      const testRequest = await storage.getTestRequest(testRequestId);
      
      if (!testRequest) {
        return res.status(404).json({ success: false, message: 'Test request not found' });
      }
      
      const assignmentsSchema = z.array(
        z.object({
          testMethodId: z.number(),
          assignedTo: z.number(),
          dueDate: z.string(),
          priority: z.string().default('medium')
        })
      );
      
      const validatedData = assignmentsSchema.parse(req.body);
      
      // Create all assignments
      const createdAssignments = [];
      for (const assignmentData of validatedData) {
        const assignment = await storage.createTestAssignment({
          ...assignmentData,
          testRequestId,
          status: 'assigned',
          assignmentDate: new Date()
        });
        createdAssignments.push(assignment);
      }
      
      // Update test request status
      await storage.updateTestRequest(testRequestId, { status: 'assigned' });
      
      res.status(201).json({ success: true, data: createdAssignments });
    } catch (error) {
      console.error('Error creating bulk test assignments:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ success: false, message: 'Invalid input', errors: error.errors });
      }
      res.status(500).json({ 
        success: false, 
        message: 'Failed to create bulk test assignments', 
        error: error.message 
      });
    }
  });
}