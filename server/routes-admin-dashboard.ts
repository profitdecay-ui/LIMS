// Admin dashboard API endpoint
import { Express } from "express";
import { storage } from "./storage";

export function registerAdminDashboardRoutes(app: Express) {
  app.get("/api/dashboard/admin", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      // Get real data for admin dashboard
      const products = await storage.listProducts();
      const formulations = await storage.listFormulations();
      const standards = await storage.getStandardsByProduct(0); // 0 means all products
      const activeProducts = products.filter(p => p.status === 'active');
      
      // Get test requests
      const testRequests = await storage.listTestRequests();
      const pendingTests = testRequests.filter(req => req.status === 'pending' || req.status === 'in_progress');
      const completedTests = testRequests.filter(req => req.status === 'completed');
      
      // Get production batches
      const batches = await storage.listProductionBatches();
      const activeBatches = batches.filter(batch => batch.status === 'active');
      
      // Get users
      const users = await storage.listUsers();
      
      // Get activity logs
      const recentActivity = await storage.getActivityLogs(0, 10); // 0 means all users
      
      // Get inventory summary
      const inventoryItems = await storage.listInventoryItems();
      
      // Organize inventory items by category
      const inventoryCategories: Record<string, {id: string, name: string, total_items: number, low_stock: number, expired: number}> = {};
      
      // Process inventory items
      inventoryItems.forEach(item => {
        const category = item.category || 'Other';
        
        if (!inventoryCategories[category]) {
          inventoryCategories[category] = {
            id: `CAT-${Object.keys(inventoryCategories).length + 1}`,
            name: category,
            total_items: 0,
            low_stock: 0,
            expired: 0
          };
        }
        
        inventoryCategories[category].total_items++;
        
        // Check if low stock
        if (item.quantity !== null && item.minQuantity !== null && item.quantity < item.minQuantity) {
          inventoryCategories[category].low_stock++;
        }
        
        // Check if expired
        if (item.expiryDate && new Date(item.expiryDate) < new Date()) {
          inventoryCategories[category].expired++;
        }
      });
      
      res.json({
        stats: {
          products: products.length,
          active_products: activeProducts.length,
          formulations: formulations.length,
          standards: standards.length,
          completed_tests: completedTests.length,
          pending_tests: pendingTests.length,
          active_batches: activeBatches.length,
          users: users.length
        },
        recentActivity: recentActivity.map(log => ({
          id: `ACT-${log.id}`,
          user: users.find(u => u.id === log.userId)?.fullName || 'Unknown User',
          role: users.find(u => u.id === log.userId)?.role || 'Unknown Role',
          action: log.action,
          resource_type: log.entityType || 'unknown',
          resource_name: log.entityName || '',
          timestamp: new Date(log.createdAt).toLocaleString('vi-VN'),
          details: (typeof log.details === 'string') ? log.details : JSON.stringify(log.details)
        })),
        upcomingDeadlines: [], // This would be implemented when we have deadlines in the system
        pendingApprovals: [], // This would be implemented when we have approvals in the system
        inventorySummary: Object.values(inventoryCategories)
      });
    } catch (error) {
      console.error('Error getting admin dashboard:', error);
      res.status(500).json({ message: "Failed to retrieve dashboard data" });
    }
  });
}