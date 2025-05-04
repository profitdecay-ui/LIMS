/**
 * Routes for test requests functionality - used by researchers to create test requests
 */
import { Express, Request, Response } from 'express';
import { z } from 'zod';
import { storage } from './storage';
import { isAuthenticated, isResearcher } from './middleware';
import { db } from './db-sqlite';
import { testAssignments } from '../shared/schema';
import { eq } from 'drizzle-orm';

export function registerTestRequestsRoutes(app: Express) {
  // Get all test requests
  app.get('/api/test-requests', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const testRequests = await storage.listTestRequests();
      
      // Enhance with user names
      const enhancedRequests = await Promise.all(
        testRequests.map(async (request) => {
          let requestedBy;
          let createdBy;
          
          try {
            requestedBy = await storage.getUser(request.requested_by);
            createdBy = await storage.getUser(request.created_by);
          } catch (err) {
            console.warn('Error fetching related data for test request:', err);
          }
          
          return {
            ...request,
            requested_by_name: requestedBy?.fullName || 'Unknown',
            created_by_name: createdBy?.fullName || 'Unknown'
          };
        })
      );
      
      res.json({ success: true, data: enhancedRequests });
    } catch (error) {
      console.error('Error getting test requests:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to get test requests', 
        error: error.message 
      });
    }
  });

  // Get active (pending + in progress) test requests
  app.get('/api/test-requests/active', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const activeRequests = await storage.getActiveTestRequests();
      
      res.json({ success: true, data: activeRequests });
    } catch (error) {
      console.error('Error getting active test requests:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to get active test requests', 
        error: error.message 
      });
    }
  });

  // Get test request by ID
  app.get('/api/test-requests/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const testRequest = await storage.getTestRequest(id);
      
      if (!testRequest) {
        return res.status(404).json({ success: false, message: 'Test request not found' });
      }
      
      // Get related users
      const requestedBy = await storage.getUser(testRequest.requested_by);
      const createdBy = await storage.getUser(testRequest.created_by);
      
      // Get assignments for this request
      const assignments = await db.select().from(testAssignments)
        .where(eq(testAssignments.testRequestId, testRequest.id));
        
      // Enhance with additional data
      const enhancedAssignments = await Promise.all(
        assignments.map(async (assignment) => {
          const assignedTo = await storage.getUser(assignment.assignedTo);
          const testMethod = await storage.getTestMethod(assignment.testMethodId);
          
          return {
            ...assignment,
            assignedToName: assignedTo?.fullName || 'Unknown',
            testMethodName: testMethod?.name || 'Unknown'
          };
        })
      );
      
      const enhancedRequest = {
        ...testRequest,
        requested_by_name: requestedBy?.fullName || 'Unknown',
        created_by_name: createdBy?.fullName || 'Unknown',
        assignments: enhancedAssignments
      };
      
      res.json({ success: true, data: enhancedRequest });
    } catch (error) {
      console.error('Error getting test request:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to get test request', 
        error: error.message 
      });
    }
  });

  // Generate a request code in the format abcd-XXyy
  // where abcd is sequential number from 0001-9999
  // XX is year (e.g. 25 for 2025)
  // yy is test type code (e.g. KH for quality control, NC for research)
  const generateRequestCode = async (testType: string) => {
    // Get current year (last 2 digits)
    const currentYear = new Date().getFullYear().toString().slice(-2);
    
    // Map test type to code
    const testTypeMap: Record<string, string> = {
      'quality_control': 'KH', // Kiểm hóa
      'research': 'NC',        // Nghiên cứu
      'stability': 'ĐD',       // Độ ổn định
      'validation': 'VL',      // Validation
      'development': 'PT',     // Phát triển
    };
    
    const typeCode = testTypeMap[testType] || 'OT'; // Other if not mapped
    
    try {
      // Get all existing test requests to find the latest sequence number
      const allRequests = await storage.listTestRequests();
      
      // Find the highest sequential number in the existing codes
      let highestSeq = 0;
      
      allRequests.forEach(request => {
        if (request.code && request.code.includes('-')) {
          const parts = request.code.split('-');
          if (parts.length === 2) {
            const seqStr = parts[0];
            const seqNum = parseInt(seqStr, 10);
            if (!isNaN(seqNum) && seqNum > highestSeq) {
              highestSeq = seqNum;
            }
          }
        }
      });
      
      // Increment the sequence number and pad with zeros to 4 digits
      const nextSeq = (highestSeq + 1).toString().padStart(4, '0');
      
      // Construct the code
      return `${nextSeq}-${currentYear}${typeCode}`;
    } catch (error) {
      console.error('Error generating request code:', error);
      // Fallback code generation
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      return `${randomNum}-${currentYear}${typeCode}`;
    }
  };

  // Create new test request (Researcher only)
  app.post('/api/test-requests', isAuthenticated, isResearcher, async (req: Request, res: Response) => {
    try {
      const requestSchema = z.object({
        name: z.string(),
        batch_number: z.string().optional(),
        product_id: z.number().optional(),
        test_type: z.string(),
        priority: z.string().default('normal'),
        notes: z.string().optional(),
        requested_by: z.number().optional()
      });
      
      const validatedData = requestSchema.parse(req.body);
      
      // Set the current user as requested_by if not provided
      if (!validatedData.requested_by) {
        validatedData.requested_by = req.user?.id;
      }
      
      // Generate a unique code for the test request
      const code = await generateRequestCode(validatedData.test_type);
      
      // Create the test request with the generated code
      const testRequest = await storage.createTestRequest({
        ...validatedData,
        code,
        created_by: req.user?.id,
        request_date: new Date().toISOString().split('T')[0],
        status: 'pending'
      });
      
      res.status(201).json({ success: true, data: testRequest });
    } catch (error) {
      console.error('Error creating test request:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ success: false, message: 'Invalid input', errors: error.errors });
      }
      res.status(500).json({ 
        success: false, 
        message: 'Failed to create test request', 
        error: error.message 
      });
    }
  });

  // Update test request
  app.put('/api/test-requests/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const testRequest = await storage.getTestRequest(id);
      
      if (!testRequest) {
        return res.status(404).json({ success: false, message: 'Test request not found' });
      }
      
      // Only allow researchers or team leaders to update, and only if status is pending
      const isCreator = testRequest.created_by === req.user?.id;
      const isTeamLeader = req.user?.role === 'team_leader';
      
      if (!isCreator && !isTeamLeader) {
        return res.status(403).json({ 
          success: false, 
          message: 'Not authorized to update this test request' 
        });
      }
      
      // Only allow updates to pending requests (unless user is team leader)
      if (testRequest.status !== 'pending' && !isTeamLeader) {
        return res.status(403).json({ 
          success: false, 
          message: 'Cannot update a test request that is already in progress or completed' 
        });
      }
      
      const requestSchema = z.object({
        name: z.string().optional(),
        batch_number: z.string().optional(),
        product_id: z.number().optional(),
        test_type: z.string().optional(),
        priority: z.string().optional(),
        notes: z.string().optional(),
        requested_by: z.number().optional(),
        status: z.string().optional()
      });
      
      const validatedData = requestSchema.parse(req.body);
      
      // Only team leaders can change the status
      if (validatedData.status && !isTeamLeader) {
        delete validatedData.status;
      }
      
      // Update the test request
      const updatedRequest = await storage.updateTestRequest(id, validatedData);
      
      res.json({ success: true, data: updatedRequest });
    } catch (error) {
      console.error('Error updating test request:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ success: false, message: 'Invalid input', errors: error.errors });
      }
      res.status(500).json({ 
        success: false, 
        message: 'Failed to update test request', 
        error: error.message 
      });
    }
  });

  // Get test requests by user (requested_by)
  app.get('/api/users/:userId/test-requests', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.userId);
      
      // Check if user exists
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }
      
      // Only allow users to see their own requests (unless admin or team leader)
      if (userId !== req.user?.id && req.user?.role !== 'admin' && req.user?.role !== 'team_leader') {
        return res.status(403).json({ 
          success: false, 
          message: 'Not authorized to view another user\'s test requests' 
        });
      }
      
      // Filter test requests by requested_by
      const allRequests = await storage.listTestRequests();
      const userRequests = allRequests.filter(req => req.requested_by === userId);
      
      res.json({ success: true, data: userRequests });
    } catch (error) {
      console.error('Error getting user test requests:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to get user test requests', 
        error: error.message 
      });
    }
  });

  // Get my test requests
  app.get('/api/my-test-requests', isAuthenticated, async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      // Filter test requests by requested_by = current user
      const allRequests = await storage.listTestRequests();
      const myRequests = allRequests.filter(request => request.requested_by === req.user?.id);
      
      res.json({ success: true, data: myRequests });
    } catch (error) {
      console.error('Error getting my test requests:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to get your test requests', 
        error: error.message 
      });
    }
  });
}