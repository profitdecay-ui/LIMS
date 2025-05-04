import { Express, Request, Response } from 'express';
import { z } from 'zod';
import { SQLiteStorage } from './sqlite-storage';
import { isAdmin, isAuthenticated } from './middleware';

// Schema for validating assignment data
const inventoryAssignmentSchema = z.object({
  userId: z.number(),
  sections: z.array(z.string())
});

export function registerInventoryAssignmentRoutes(app: Express, storage: SQLiteStorage) {
  // Get all inventory assignments
  app.get('/api/inventory/assignments/all', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const assignments = await storage.getInventoryAssignments();
      res.json(assignments);
    } catch (error) {
      console.error('Error fetching inventory assignments:', error);
      res.status(500).json({ message: 'Failed to fetch inventory assignments' });
    }
  });

  // Get assignments for a specific user
  app.get('/api/inventory/assignments/user/:userId', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = Number(req.params.userId);
      if (isNaN(userId)) {
        return res.status(400).json({ message: 'Invalid user ID' });
      }

      const assignments = await storage.getInventoryAssignmentsByUser(userId);
      res.json(assignments);
    } catch (error) {
      console.error('Error fetching user inventory assignments:', error);
      res.status(500).json({ message: 'Failed to fetch user inventory assignments' });
    }
  });

  // Get assignment by section
  app.get('/api/inventory/assignments/section/:sectionType', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const sectionType = req.params.sectionType;
      if (!sectionType) {
        return res.status(400).json({ message: 'Invalid section type' });
      }

      const assignments = await storage.getInventoryAssignmentsBySection(sectionType);
      res.json(assignments);
    } catch (error) {
      console.error('Error fetching section inventory assignments:', error);
      res.status(500).json({ message: 'Failed to fetch section inventory assignments' });
    }
  });

  // Check if a user has permission to manage a specific inventory section
  app.get('/api/inventory/permissions/:sectionType', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const sectionType = req.params.sectionType;
      
      if (!sectionType) {
        return res.status(400).json({ message: 'Invalid section type' });
      }

      // Admin users always have permission
      if (req.user!.role === 'admin' || req.user!.isadmin) {
        return res.json({ hasPermission: true, isAdmin: true });
      }

      const hasPermission = await storage.checkInventoryPermission(userId, sectionType);
      res.json({ hasPermission, isAdmin: false });
    } catch (error) {
      console.error('Error checking inventory permissions:', error);
      res.status(500).json({ message: 'Failed to check inventory permissions' });
    }
  });

  // Create or update inventory assignments - admin only
  app.post('/api/inventory/assignments', isAuthenticated, isAdmin, async (req: Request, res: Response) => {
    try {
      const data = inventoryAssignmentSchema.parse(req.body);
      
      // Create an activity log entry
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'update',
        entityType: 'inventory_assignment',
        details: {
          userId: data.userId,
          sections: data.sections,
          message: 'Updated inventory section permissions'
        }
      });

      // Update the assignments
      const result = await storage.updateInventoryAssignments(data.userId, data.sections, req.user!.id);
      res.json(result);
    } catch (error) {
      console.error('Error updating inventory assignments:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid assignment data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to update inventory assignments' });
    }
  });

  // Delete assignment - admin only
  app.delete('/api/inventory/assignments/:userId', isAuthenticated, isAdmin, async (req: Request, res: Response) => {
    try {
      const userId = Number(req.params.userId);
      if (isNaN(userId)) {
        return res.status(400).json({ message: 'Invalid user ID' });
      }

      // Create an activity log entry
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'delete',
        entityType: 'inventory_assignment',
        details: {
          userId: userId,
          message: 'Deleted all inventory section permissions for user'
        }
      });

      await storage.deleteInventoryAssignments(userId);
      res.json({ success: true });
    } catch (error) {
      console.error('Error deleting inventory assignments:', error);
      res.status(500).json({ message: 'Failed to delete inventory assignments' });
    }
  });
}