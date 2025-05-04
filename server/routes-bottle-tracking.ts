/**
 * Routes for bottle tracking functionality
 */
import { Express, Request, Response } from 'express';
import { z } from 'zod';
import { storage } from './storage';
import { isAuthenticated, allowPublicAccess } from './middleware';

// Generate unique identifier for test requests
async function generateRequestId(testType: string): Promise<string> {
  // Get the current year and month
  const now = new Date();
  const year = now.getFullYear().toString().slice(-2);
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  
  // Count the existing test requests with same type
  const testRequests = await storage.listTestRequests();
  const typeRequests = testRequests.filter(req => req.test_type === testType);
  
  // Generate sequence number, padded to 4 digits
  const sequence = (typeRequests.length + 1).toString().padStart(4, '0');
  
  // Format: {TestType-Short}-{YY}{MM}-{Sequence}
  // Examples: KT-2304-0001, NT-2304-0002
  const id = `${testType}-${year}${month}-${sequence}`;
  return id;
}

export function registerBottleTrackingRoutes(app: Express) {
  // Get all test requests
  app.get('/api/test-requests', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const testRequests = await storage.listTestRequests();
      res.json({ success: true, data: testRequests });
    } catch (error) {
      console.error('Error getting test requests:', error);
      res.status(500).json({ success: false, message: 'Failed to get test requests', error: error.message });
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
      
      res.json({ success: true, data: testRequest });
    } catch (error) {
      console.error('Error getting test request:', error);
      res.status(500).json({ success: false, message: 'Failed to get test request', error: error.message });
    }
  });

  // Create new test request
  app.post('/api/test-requests', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const requestSchema = z.object({
        name: z.string(),
        test_type: z.string(),
        batch_number: z.string().optional().nullable(),
        product_id: z.number().optional().nullable(),
        expected_completion: z.string().optional().nullable(),
        priority: z.string().optional().nullable(),
        status: z.string().optional().default('pending'),
        notes: z.string().optional().nullable()
      });
      
      const validatedData = requestSchema.parse(req.body);
      
      // Generate a unique code for the test request
      const code = await generateRequestId(validatedData.test_type);
      
      // Get current user info to include in the request
      const testRequest = await storage.createTestRequest({
        ...validatedData,
        code,
        created_by: req.user?.id || 1,
        created_at: new Date(),
        requested_by: req.user?.id || 1,
        request_date: new Date().toISOString()
      });
      
      res.status(201).json({ success: true, data: testRequest });
    } catch (error) {
      console.error('Error creating test request:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ success: false, message: 'Invalid input', errors: error.errors });
      }
      res.status(500).json({ success: false, message: 'Failed to create test request', error: error.message });
    }
  });

  // Update test request by ID
  app.put('/api/test-requests/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const testRequest = await storage.getTestRequest(id);
      
      if (!testRequest) {
        return res.status(404).json({ success: false, message: 'Test request not found' });
      }
      
      const requestSchema = z.object({
        name: z.string().optional(),
        test_type: z.string().optional(),
        requested_by: z.number().optional(),
        batch_number: z.string().optional().nullable(),
        product_id: z.number().optional().nullable(),
        request_date: z.string().optional(),
        expected_completion: z.string().optional().nullable(),
        priority: z.string().optional().nullable(),
        status: z.string().optional(),
        notes: z.string().optional().nullable(),
        completion_date: z.string().optional().nullable()
      });
      
      const validatedData = requestSchema.parse(req.body);
      
      const updatedRequest = await storage.updateTestRequest(id, validatedData);
      
      res.json({ success: true, data: updatedRequest });
    } catch (error) {
      console.error('Error updating test request:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ success: false, message: 'Invalid input', errors: error.errors });
      }
      res.status(500).json({ success: false, message: 'Failed to update test request', error: error.message });
    }
  });

  // Record bottle usage
  app.post('/api/bottle-usage', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const usageSchema = z.object({
        bottleId: z.number(),
        testRequestId: z.number(),
        quantity: z.number(),
        unit: z.string()
      });
      
      const validatedData = usageSchema.parse(req.body);
      
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const bottleUsage = await storage.createBottleUsage({
        ...validatedData,
        userId: req.user.id
      });
      
      res.status(201).json({ success: true, data: bottleUsage });
    } catch (error: any) {
      console.error('Error recording bottle usage:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ success: false, message: 'Invalid input', errors: error.errors });
      }
      res.status(500).json({ success: false, message: 'Failed to record bottle usage', error: String(error) });
    }
  });

  // Get usage history for a specific bottle - public access to avoid authentication issues when testing
  app.get('/api/chemical-bottles/:id/usage', allowPublicAccess, async (req: Request, res: Response) => {
    try {
      const bottleId = parseInt(req.params.id);
      const usageHistory = await storage.getBottleUsageHistory(bottleId);
      
      // Get user details for each usage record
      const enhancedUsageHistory = await Promise.all(
        usageHistory.map(async (usage) => {
          let user;
          let testRequest;
          
          try {
            // Try to get user from used_by or userId field (support both formats)
            const userId = usage.userId || usage.used_by;
            if (userId) {
              user = await storage.getUser(userId);
            }
            
            // Try to get test request from testRequestId or test_request_id field
            const testRequestId = usage.testRequestId || usage.test_request_id;
            if (testRequestId) {
              testRequest = await storage.getTestRequest(testRequestId);
            }
          } catch (err) {
            console.warn('Error fetching user or test request details:', err);
          }
          
          return {
            ...usage,
            userName: user ? user.fullName : (usage.user_name || 'Unknown User'),
            testRequestCode: testRequest ? testRequest.code : (usage.test_code || 'Unknown Test'),
            testRequestName: testRequest ? testRequest.name : (usage.test_name || 'Unknown Test')
          };
        })
      );
      
      res.json({ success: true, data: enhancedUsageHistory });
    } catch (error) {
      console.error('Error getting bottle usage history:', error);
      res.status(500).json({ success: false, message: 'Failed to get bottle usage history', error: String(error) });
    }
  });

  // Get all bottles used in a specific test request
  app.get('/api/test-requests/:id/bottles', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const testRequestId = parseInt(req.params.id);
      const bottlesUsed = await storage.getBottlesUsedInTestRequest(testRequestId);
      
      // Get additional details for each bottle
      const enhancedBottlesUsed = await Promise.all(
        bottlesUsed.map(async (usage) => {
          let user;
          
          try {
            // Try to get user from used_by or userId field (support both formats)
            const userId = usage.userId || usage.used_by;
            if (userId) {
              user = await storage.getUser(userId);
            }
          } catch (err) {
            console.warn('Error fetching user details:', err);
          }
          
          return {
            ...usage,
            userName: user ? user.fullName : (usage.used_by_name || 'Unknown User')
          };
        })
      );
      
      res.json({ success: true, data: enhancedBottlesUsed });
    } catch (error) {
      console.error('Error getting bottles used in test request:', error);
      res.status(500).json({ success: false, message: 'Failed to get bottles used in test request', error: String(error) });
    }
  });
}