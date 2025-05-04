import { Express } from 'express';
import { storage } from './storage';
import { z } from 'zod';
import { allowPublicAccess } from './middleware';
import { insertInventoryItemSchema } from '@shared/schema';
import multer from 'multer';
import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse';

// Set up multer for file uploads
const upload = multer({ 
  dest: 'uploads/',
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max file size
  },
  fileFilter: (req, file, cb) => {
    // Accept only csv files
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  }
});

export function registerInventoryRoutes(app: Express) {
  // Get all inventory items
  app.get('/api/inventory', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      const inventoryItems = await storage.listInventoryItems();
      res.json(inventoryItems);
    } catch (error) {
      console.error('Error retrieving inventory items:', error);
      res.status(500).json({ message: 'Failed to retrieve inventory items' });
    }
  });

  // Get a specific inventory item by ID
  app.get('/api/inventory/:id', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      const itemId = Number(req.params.id);
      const item = await storage.getInventoryItem(itemId);
      
      if (!item) {
        return res.status(404).json({ message: 'Inventory item not found' });
      }
      
      // Get detailed information based on item type
      let detailedItem = { ...item, details: {} };
      
      switch (item.type) {
        case 'chemical': {
          const db = await storage.getDB();
          const chemical = db.prepare('SELECT * FROM chemicals WHERE id = ?').get(itemId);
          if (chemical) {
            detailedItem.details = chemical;
          }
          break;
        }
        case 'equipment': {
          const db = await storage.getDB();
          const equipment = db.prepare('SELECT * FROM equipment WHERE id = ?').get(itemId);
          if (equipment) {
            detailedItem.details = equipment;
          }
          break;
        }
        case 'reference': {
          const db = await storage.getDB();
          const referenceStandard = db.prepare('SELECT * FROM reference_standards WHERE id = ?').get(itemId);
          if (referenceStandard) {
            detailedItem.details = referenceStandard;
          }
          break;
        }
        case 'solution': {
          const db = await storage.getDB();
          const solution = db.prepare('SELECT * FROM standard_solutions WHERE id = ?').get(itemId);
          if (solution) {
            detailedItem.details = solution;
          }
          break;
        }
        case 'reagent': {
          const db = await storage.getDB();
          const reagent = db.prepare('SELECT * FROM prepared_reagents WHERE id = ?').get(itemId);
          if (reagent) {
            detailedItem.details = reagent;
          }
          break;
        }
      }
      
      res.json(detailedItem);
    } catch (error) {
      console.error('Error retrieving inventory item:', error);
      res.status(500).json({ message: 'Failed to retrieve inventory item' });
    }
  });

  // Create a new inventory item
  app.post('/api/inventory', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      const userData = req.body;
      
      // Add user ID to the data
      userData.createdBy = req.user!.id;
      
      // Validate input data
      const validatedData = insertInventoryItemSchema.parse(userData);
      
      // Create the inventory item based on its type
      let createdItem;
      
      switch (validatedData.type) {
        case 'chemical':
          const chemicalData = {
            inventoryItemId: 0, // This will be set by createInventoryItem
            ...validatedData.details
          };
          createdItem = await storage.createChemical(chemicalData);
          break;
          
        case 'equipment':
          const equipmentData = {
            inventoryItemId: 0, // This will be set by createInventoryItem
            ...validatedData.details
          };
          createdItem = await storage.createEquipment(equipmentData);
          break;
          
        case 'reference':
          const standardData = {
            inventoryItemId: 0, // This will be set by createInventoryItem
            ...validatedData.details
          };
          createdItem = await storage.createReferenceStandard(standardData);
          break;
          
        default:
          // Just create a basic inventory item
          createdItem = await storage.createInventoryItem(validatedData);
      }
      
      // Log activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'create',
        entityType: 'inventory_item',
        details: {
          itemId: createdItem.id,
          itemName: validatedData.name,
          itemType: validatedData.type
        }
      });
      
      res.status(201).json(createdItem);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid inventory item data', errors: error.errors });
      }
      console.error('Error creating inventory item:', error);
      res.status(500).json({ message: 'Failed to create inventory item' });
    }
  });

  // Update an inventory item
  app.put('/api/inventory/:id', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      const itemId = Number(req.params.id);
      const updates = req.body;
      
      // Get the existing item to check its type
      const existingItem = await storage.getInventoryItem(itemId);
      
      if (!existingItem) {
        return res.status(404).json({ message: 'Inventory item not found' });
      }
      
      // Update the inventory item
      const updatedItem = await storage.updateInventoryItem(itemId, updates);
      
      // Handle type-specific updates
      if (updates.details) {
        switch (existingItem.type) {
          case 'chemical': {
            const chemical = await storage.getChemicalByInventoryId(itemId);
            if (chemical) {
              await storage.updateChemical(chemical.id, updates.details);
            }
            break;
          }
          
          case 'equipment': {
            const equipment = await storage.getEquipmentByInventoryId(itemId);
            if (equipment) {
              await storage.updateEquipment(equipment.id, updates.details);
            }
            break;
          }
          
          case 'reference': {
            const standard = await storage.getReferenceStandardByInventoryId(itemId);
            if (standard) {
              await storage.updateReferenceStandard(standard.id, updates.details);
            }
            break;
          }
        }
      }
      
      // Log activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'update',
        entityType: 'inventory_item',
        details: {
          itemId: itemId,
          itemName: existingItem.name,
          itemType: existingItem.type,
          changes: updates
        }
      });
      
      res.json(updatedItem);
    } catch (error) {
      console.error('Error updating inventory item:', error);
      res.status(500).json({ message: 'Failed to update inventory item' });
    }
  });

  // Delete an inventory item
  app.delete('/api/inventory/:id', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      const itemId = Number(req.params.id);
      
      // Get the item before deleting for logging
      const item = await storage.getInventoryItem(itemId);
      
      if (!item) {
        return res.status(404).json({ message: 'Inventory item not found' });
      }
      
      // Check if the user has permission to manage this inventory section
      const accessCheck = await checkInventoryPermission(req.user!.id, item.type);
      if (!accessCheck.hasAccess && !accessCheck.isAdmin) {
        return res.status(403).json({ 
          message: 'Bạn không có quyền quản lý khu vực kho này',
          details: 'Chỉ người được phân công quản lý mới có thể thực hiện thao tác này'
        });
      }
      
      // Execute deletion based on item type
      let deleted = false;
      
      switch (item.type) {
        case 'chemical': {
          deleted = await storage.deleteChemical(itemId);
          break;
        }
        
        case 'equipment': {
          deleted = await storage.deleteEquipment(itemId);
          break;
        }
        
        case 'reference': {
          deleted = await storage.deleteReferenceStandard(itemId);
          break;
        }
        
        case 'solution': {
          deleted = await storage.deleteStandardSolution(itemId);
          break;
        }
        
        case 'reagent': {
          deleted = await storage.deletePreparedReagent(itemId);
          break;
        }
        
        default:
          return res.status(400).json({ message: 'Unsupported inventory type' });
      }
      
      if (!deleted) {
        return res.status(500).json({ message: 'Failed to delete inventory item' });
      }
      
      // Log activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'delete',
        entityType: 'inventory_item',
        details: {
          itemId: itemId,
          itemName: item.name,
          itemType: item.type
        }
      });
      
      res.json({ message: 'Inventory item deleted successfully' });
    } catch (error) {
      console.error('Error deleting inventory item:', error);
      res.status(500).json({ message: 'Failed to delete inventory item' });
    }
  });
  
  // Get inventory audit logs for a specific item
  app.get('/api/inventory/:id/logs', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      const itemId = Number(req.params.id);
      
      // Check if item exists
      const item = await storage.getInventoryItem(itemId);
      if (!item) {
        return res.status(404).json({ message: 'Inventory item not found' });
      }
      
      // Get logs for this item
      const logs = await storage.getInventoryItemLogs(itemId);
      
      res.json(logs);
    } catch (error) {
      console.error('Error fetching inventory item logs:', error);
      res.status(500).json({ message: 'Failed to fetch inventory logs' });
    }
  });
  
  // Helper function to check if user has permission for inventory section
  async function checkInventoryPermission(userId: number, sectionType: string) {
    // Admin always has access
    const user = await storage.getUser(userId);
    if (user?.role === 'admin') {
      return { hasAccess: true, isAdmin: true };
    }
    
    // Check if user is assigned to this inventory section
    const userAssignments = await storage.getInventoryAssignments(userId);
    const hasAccess = userAssignments.includes(sectionType);
    
    return { hasAccess, isAdmin: false };
  }

  // Get all chemicals with detailed information
  app.get('/api/chemicals', allowPublicAccess, async (req, res) => {
    try {
      // Use direct DB query to get all columns
      const db = await storage.getDB();
      const chemicals = db.prepare(`
        SELECT * FROM chemicals
        ORDER BY name
      `).all();

      // For each chemical, get its bottles
      const chemicalsWithBottles = await Promise.all(
        chemicals.map(async (chemical) => {
          // Get all bottles for this chemical
          try {
            const bottles = db.prepare(`
              SELECT * FROM chemical_bottles 
              WHERE chemical_id = ?
              ORDER BY bottle_number
            `).all(chemical.id);
            
            return {
              ...chemical,
              bottles: bottles
            };
          } catch (err) {
            console.error(`Error fetching bottles for chemical ${chemical.id}:`, err);
            return {
              ...chemical,
              bottles: []
            };
          }
        })
      );
      
      res.json(chemicalsWithBottles);
    } catch (error) {
      console.error('Error retrieving chemicals:', error);
      res.status(500).json({ message: 'Failed to retrieve chemicals' });
    }
  });
  
  // Get a specific chemical by ID
  app.get('/api/chemicals/:id', allowPublicAccess, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const chemical = await storage.getChemical(id);
      
      if (!chemical) {
        return res.status(404).json({ message: 'Hóa chất không tồn tại' });
      }
      
      res.json(chemical);
    } catch (error) {
      console.error('Error retrieving chemical:', error);
      res.status(500).json({ message: 'Failed to retrieve chemical' });
    }
  });
  
  // Get all bottles for a specific chemical
  app.get('/api/chemicals/:id/bottles', allowPublicAccess, async (req, res) => {
    try {
      const chemicalId = Number(req.params.id);
      
      // Check if chemical exists
      const chemical = await storage.getChemical(chemicalId);
      if (!chemical) {
        return res.status(404).json({ message: 'Hóa chất không tồn tại' });
      }
      
      // Get all bottles for this chemical
      const bottles = await storage.getChemicalBottles(chemicalId);
      
      res.json(bottles);
    } catch (error) {
      console.error('Error retrieving chemical bottles:', error);
      res.status(500).json({ message: 'Failed to retrieve chemical bottles' });
    }
  });
  
  // Get a specific bottle by ID
  app.get('/api/chemical-bottles/:id', allowPublicAccess, async (req, res) => {
    try {
      const bottleId = Number(req.params.id);
      const db = await storage.getDB();
      
      // Get bottle with chemical info
      const bottle = db.prepare(`
        SELECT 
          cb.*,
          c.name,
          c.code,
          c.specification as quycach,
          c.origin as xuatxu,
          c.concentration as hamluong,
          cb.bottle_number as chaiso,
          cb.batch_number as solo,
          cb.entry_date as ngaynhap,
          cb.expiry_date as hansd,
          cb.open_date as ngaymo,
          cb.opener as nguoimo,
          cb.delivery_person as nguoigiaohang,
          cb.receiver as nguoinhan,
          cb.status as state
        FROM chemical_bottles cb
        JOIN chemicals c ON cb.chemical_id = c.id
        WHERE cb.id = ?
      `).get(bottleId);
      
      if (!bottle) {
        return res.status(404).json({ message: 'Chai hóa chất không tồn tại' });
      }
      
      res.json(bottle);
    } catch (error) {
      console.error('Error retrieving chemical bottle:', error);
      res.status(500).json({ message: 'Failed to retrieve chemical bottle' });
    }
  });
  
  // Create a new bottle for a chemical
  app.post('/api/chemicals/:id/bottles', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      const chemicalId = Number(req.params.id);
      
      // Check if chemical exists
      const chemical = await storage.getChemical(chemicalId);
      if (!chemical) {
        return res.status(404).json({ message: 'Hóa chất không tồn tại' });
      }
      
      // Check if user has permission
      const accessCheck = await checkInventoryPermission(req.user!.id, 'chemical');
      if (!accessCheck.hasAccess && !accessCheck.isAdmin) {
        return res.status(403).json({ 
          message: 'Bạn không có quyền quản lý khu vực hóa chất',
          details: 'Chỉ người được phân công quản lý mới có thể thực hiện thao tác này'
        });
      }
      
      const bottleData = req.body;
      const db = await storage.getDB();
      
      // Insert new bottle
      const result = db.prepare(`
        INSERT INTO chemical_bottles (
          chemical_id,
          bottle_number,
          batch_number,
          entry_date,
          expiry_date,
          open_date,
          opener,
          delivery_person,
          receiver,
          note,
          status,
          created_by,
          initial_amount,
          unit,
          remaining_amount
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        chemicalId,
        bottleData.chaiso || bottleData.bottle_number,
        bottleData.solo || bottleData.batch_number,
        bottleData.ngaynhap || bottleData.entry_date,
        bottleData.hansd || bottleData.expiry_date,
        bottleData.ngaymo || bottleData.open_date,
        bottleData.nguoimo || bottleData.opener,
        bottleData.nguoigiaohang || bottleData.delivery_person,
        bottleData.nguoinhan || bottleData.receiver,
        bottleData.note,
        bottleData.state || bottleData.status || 'active',
        req.user!.id,
        bottleData.initial_amount,
        bottleData.unit,
        bottleData.initial_amount // Số lượng còn lại ban đầu bằng số lượng ban đầu
      );
      
      // Get the newly created bottle
      const newBottle = db.prepare(`
        SELECT * FROM chemical_bottles WHERE id = ?
      `).get(result.lastInsertRowid);
      
      // Log activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'create',
        entityType: 'chemical_bottle',
        details: {
          bottleId: newBottle.id,
          chemicalId: chemicalId,
          chemicalName: chemical.name,
          bottleNumber: newBottle.bottle_number
        }
      });
      
      res.status(201).json({
        ...newBottle,
        name: chemical.name,
        code: chemical.code
      });
    } catch (error) {
      console.error('Error creating chemical bottle:', error);
      res.status(500).json({ message: 'Failed to create chemical bottle' });
    }
  });
  
  // Update a bottle
  app.put('/api/chemical-bottles/:id', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      const bottleId = Number(req.params.id);
      const db = await storage.getDB();
      
      // Check if bottle exists
      const existingBottle = db.prepare(`
        SELECT * FROM chemical_bottles WHERE id = ?
      `).get(bottleId);
      
      if (!existingBottle) {
        return res.status(404).json({ message: 'Chai hóa chất không tồn tại' });
      }
      
      // Check if user has permission
      const accessCheck = await checkInventoryPermission(req.user!.id, 'chemical');
      if (!accessCheck.hasAccess && !accessCheck.isAdmin) {
        return res.status(403).json({ 
          message: 'Bạn không có quyền quản lý khu vực hóa chất',
          details: 'Chỉ người được phân công quản lý mới có thể thực hiện thao tác này'
        });
      }
      
      const updates = req.body;
      
      // Update the bottle
      db.prepare(`
        UPDATE chemical_bottles SET
          bottle_number = ?,
          batch_number = ?,
          entry_date = ?,
          expiry_date = ?,
          open_date = ?,
          opener = ?,
          delivery_person = ?,
          receiver = ?,
          note = ?,
          status = ?,
          initial_amount = ?,
          unit = ?,
          remaining_amount = ?
        WHERE id = ?
      `).run(
        updates.chaiso || updates.bottle_number || existingBottle.bottle_number,
        updates.solo || updates.batch_number || existingBottle.batch_number,
        updates.ngaynhap || updates.entry_date || existingBottle.entry_date,
        updates.hansd || updates.expiry_date || existingBottle.expiry_date,
        updates.ngaymo || updates.open_date || existingBottle.open_date,
        updates.nguoimo || updates.opener || existingBottle.opener,
        updates.nguoigiaohang || updates.delivery_person || existingBottle.delivery_person,
        updates.nguoinhan || updates.receiver || existingBottle.receiver,
        updates.note || existingBottle.note,
        updates.state || updates.status || existingBottle.status,
        updates.initial_amount || existingBottle.initial_amount,
        updates.unit || existingBottle.unit,
        updates.remaining_amount || existingBottle.remaining_amount,
        bottleId
      );
      
      // Get the updated bottle
      const updatedBottle = db.prepare(`
        SELECT * FROM chemical_bottles WHERE id = ?
      `).get(bottleId);
      
      // Get chemical info to return with bottle
      const chemical = db.prepare(`
        SELECT * FROM chemicals WHERE id = ?
      `).get(updatedBottle.chemical_id);
      
      // Log activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'update',
        entityType: 'chemical_bottle',
        details: {
          bottleId: updatedBottle.id,
          chemicalId: chemical.id,
          chemicalName: chemical.name,
          bottleNumber: updatedBottle.bottle_number,
          changes: updates
        }
      });
      
      res.json({
        ...updatedBottle,
        name: chemical.name,
        code: chemical.code
      });
    } catch (error) {
      console.error('Error updating chemical bottle:', error);
      res.status(500).json({ message: 'Failed to update chemical bottle' });
    }
  });
  
  // Delete a bottle
  app.delete('/api/chemical-bottles/:id', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      const bottleId = Number(req.params.id);
      const db = await storage.getDB();
      
      // Check if bottle exists and get chemical info
      const existingBottle = db.prepare(`
        SELECT cb.*, c.name, c.code
        FROM chemical_bottles cb
        JOIN chemicals c ON cb.chemical_id = c.id
        WHERE cb.id = ?
      `).get(bottleId);
      
      if (!existingBottle) {
        return res.status(404).json({ message: 'Chai hóa chất không tồn tại' });
      }
      
      // Check if user has permission
      const accessCheck = await checkInventoryPermission(req.user!.id, 'chemical');
      if (!accessCheck.hasAccess && !accessCheck.isAdmin) {
        return res.status(403).json({ 
          message: 'Bạn không có quyền quản lý khu vực hóa chất',
          details: 'Chỉ người được phân công quản lý mới có thể thực hiện thao tác này'
        });
      }
      
      // Delete the bottle
      const result = db.prepare(`
        DELETE FROM chemical_bottles WHERE id = ?
      `).run(bottleId);
      
      if (result.changes === 0) {
        return res.status(500).json({ message: 'Failed to delete chemical bottle' });
      }
      
      // Log activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'delete',
        entityType: 'chemical_bottle',
        details: {
          bottleId: bottleId,
          chemicalId: existingBottle.chemical_id,
          chemicalName: existingBottle.name,
          bottleNumber: existingBottle.bottle_number
        }
      });
      
      res.json({ message: 'Chemical bottle deleted successfully', id: bottleId });
    } catch (error) {
      console.error('Error deleting chemical bottle:', error);
      res.status(500).json({ message: 'Failed to delete chemical bottle' });
    }
  });
  
  // Get usage history for a bottle
  app.get('/api/chemical-bottles/:id/usage', allowPublicAccess, async (req, res) => {
    try {
      const bottleId = Number(req.params.id);
      const db = await storage.getDB();
      
      // Check if bottle exists
      const bottle = db.prepare(`
        SELECT * FROM chemical_bottles WHERE id = ?
      `).get(bottleId);
      
      if (!bottle) {
        return res.status(404).json({ message: 'Chai hóa chất không tồn tại' });
      }
      
      // Check if bottle_usage table exists
      const tableExists = db.prepare(`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name='bottle_usage'
      `).get();
      
      if (!tableExists) {
        return res.json({
          bottleId,
          usages: []
        });
      }
      
      // Get usage history for this bottle
      const usages = db.prepare(`
        SELECT bu.*, tr.title as request_title 
        FROM bottle_usage bu
        LEFT JOIN test_requests tr ON bu.request_id = tr.request_id
        WHERE bu.bottle_id = ?
        ORDER BY bu.usage_date DESC
      `).all(bottleId);
      
      res.json({
        bottleId,
        usages: usages
      });
    } catch (error) {
      console.error('Error retrieving bottle usage history:', error);
      res.status(500).json({ message: 'Failed to retrieve bottle usage history' });
    }
  });
  
  // Record usage for a bottle
  app.post('/api/chemical-bottles/:id/usage', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      const bottleId = Number(req.params.id);
      const usageData = req.body;
      
      // Validate required fields
      if (!usageData.request_id || !usageData.usage_date || !usageData.used_by || !usageData.amount) {
        return res.status(400).json({ 
          message: 'Request ID, usage date, used by, and amount are required' 
        });
      }
      
      const db = await storage.getDB();
      
      // Check if bottle exists
      const bottle = db.prepare(`
        SELECT * FROM chemical_bottles WHERE id = ?
      `).get(bottleId);
      
      if (!bottle) {
        return res.status(404).json({ message: 'Chai hóa chất không tồn tại' });
      }
      
      // Check if the bottle_usage table exists and create it if it doesn't
      const tableExists = db.prepare(`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name='bottle_usage'
      `).get();
      
      if (!tableExists) {
        // Create the bottle_usage table if it doesn't exist
        db.exec(`
          CREATE TABLE bottle_usage (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            bottle_id INTEGER NOT NULL,
            request_id TEXT NOT NULL,
            usage_date TEXT NOT NULL,
            used_by TEXT NOT NULL,
            amount TEXT NOT NULL,
            purpose TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (bottle_id) REFERENCES chemical_bottles(id) ON DELETE CASCADE
          )
        `);
      }
      
      // Cập nhật số lượng còn lại của chai
      if (bottle.remaining_amount !== null && bottle.remaining_amount !== undefined) {
        // Chuyển đổi amount từ chuỗi sang số thực nếu cần
        let usedAmount = parseFloat(usageData.amount);
        if (!isNaN(usedAmount)) {
          const remainingAmount = Math.max(0, bottle.remaining_amount - usedAmount);
          
          // Cập nhật số lượng còn lại trong chai
          db.prepare(`
            UPDATE chemical_bottles 
            SET remaining_amount = ? 
            WHERE id = ?
          `).run(remainingAmount, bottleId);
        }
      }
      
      // Insert the usage record
      const result = db.prepare(`
        INSERT INTO bottle_usage (
          bottle_id, request_id, usage_date, used_by, amount, purpose
        ) VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        bottleId,
        usageData.request_id,
        usageData.usage_date,
        usageData.used_by,
        usageData.amount,
        usageData.purpose || null
      );
      
      const newUsage = {
        id: result.lastInsertRowid,
        bottle_id: bottleId,
        ...usageData
      };
      
      // Log activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'record_usage',
        entityType: 'chemical_bottle',
        details: {
          bottleId: bottleId,
          usageId: newUsage.id,
          requestId: usageData.request_id,
          amount: usageData.amount
        }
      });
      
      res.status(201).json(newUsage);
    } catch (error) {
      console.error('Error recording bottle usage:', error);
      res.status(500).json({ message: 'Failed to record bottle usage' });
    }
  });
  
  // Create a new chemical
  app.post('/api/chemicals', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      // Check if user has permission to manage chemicals
      const accessCheck = await checkInventoryPermission(req.user!.id, 'chemical');
      if (!accessCheck.hasAccess && !accessCheck.isAdmin) {
        return res.status(403).json({ 
          message: 'Bạn không có quyền quản lý khu vực hóa chất',
          details: 'Chỉ người được phân công quản lý mới có thể thực hiện thao tác này'
        });
      }
      
      const chemicalData = req.body;
      
      // Add createdBy if not present
      if (!chemicalData.createdBy) {
        chemicalData.createdBy = req.user!.id;
      }
      
      // Set current date for createdAt if not present
      if (!chemicalData.createdAt) {
        chemicalData.createdAt = new Date();
      }
      
      const newChemical = await storage.createChemical(chemicalData);
      
      // Log activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'create',
        entityType: 'chemical',
        details: {
          chemicalId: newChemical.id,
          chemicalName: newChemical.name,
          chemicalCode: newChemical.code
        }
      });
      
      res.status(201).json(newChemical);
    } catch (error) {
      console.error('Error creating chemical:', error);
      res.status(500).json({ message: 'Failed to create chemical' });
    }
  });
  
  // Update a chemical
  app.put('/api/chemicals/:id', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      const id = Number(req.params.id);
      
      // Check if chemical exists
      const existingChemical = await storage.getChemical(id);
      if (!existingChemical) {
        return res.status(404).json({ message: 'Hóa chất không tồn tại' });
      }
      
      // Check if user has permission to manage chemicals
      const accessCheck = await checkInventoryPermission(req.user!.id, 'chemical');
      if (!accessCheck.hasAccess && !accessCheck.isAdmin) {
        return res.status(403).json({ 
          message: 'Bạn không có quyền quản lý khu vực hóa chất',
          details: 'Chỉ người được phân công quản lý mới có thể thực hiện thao tác này'
        });
      }
      
      const updates = req.body;
      
      // Remove id from updates if it exists
      const { id: _, ...updateData } = updates;
      
      const updatedChemical = await storage.updateChemical(id, updateData);
      
      if (!updatedChemical) {
        return res.status(500).json({ message: 'Failed to update chemical' });
      }
      
      // Log activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'update',
        entityType: 'chemical',
        details: {
          chemicalId: id,
          chemicalName: existingChemical.name,
          chemicalCode: existingChemical.code,
          changes: updateData
        }
      });
      
      res.json(updatedChemical);
    } catch (error) {
      console.error('Error updating chemical:', error);
      res.status(500).json({ message: 'Failed to update chemical' });
    }
  });
  
  // Delete a chemical
  app.delete('/api/chemicals/:id', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      const id = Number(req.params.id);
      
      // Check if chemical exists
      const existingChemical = await storage.getChemical(id);
      if (!existingChemical) {
        return res.status(404).json({ message: 'Hóa chất không tồn tại' });
      }
      
      // Check if user has permission to manage chemicals
      const accessCheck = await checkInventoryPermission(req.user!.id, 'chemical');
      if (!accessCheck.hasAccess && !accessCheck.isAdmin) {
        return res.status(403).json({ 
          message: 'Bạn không có quyền quản lý khu vực hóa chất',
          details: 'Chỉ người được phân công quản lý mới có thể thực hiện thao tác này'
        });
      }
      
      // Delete the chemical
      const db = await storage.getDB();
      const result = db.prepare('DELETE FROM chemicals WHERE id = ?').run(id);
      
      if (result.changes === 0) {
        return res.status(500).json({ message: 'Failed to delete chemical' });
      }
      
      // Log activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'delete',
        entityType: 'chemical',
        details: {
          chemicalId: id,
          chemicalName: existingChemical.name,
          chemicalCode: existingChemical.code
        }
      });
      
      res.json({ message: 'Chemical deleted successfully', id });
    } catch (error) {
      console.error('Error deleting chemical:', error);
      res.status(500).json({ message: 'Failed to delete chemical' });
    }
  });

  // Get all equipment
  app.get('/api/equipment', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      // Use direct DB query to get all columns
      const db = await storage.getDB();
      const equipment = db.prepare(`
        SELECT * FROM equipment
        ORDER BY name
      `).all();
      
      res.json(equipment);
    } catch (error) {
      console.error('Error retrieving equipment:', error);
      res.status(500).json({ message: 'Failed to retrieve equipment' });
    }
  });

  // Get all comparison substances (previously reference standards)
  app.get('/api/reference-standards', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      // Use direct DB query to get all columns
      const db = await storage.getDB();
      const standards = db.prepare(`
        SELECT * FROM reference_standards
        ORDER BY name
      `).all();
      
      res.json(standards);
    } catch (error) {
      console.error('Error retrieving comparison substances:', error);
      res.status(500).json({ message: 'Failed to retrieve comparison substances' });
    }
  });

  // Get all standard solutions
  app.get('/api/standard-solutions', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      // Use direct DB query to get all columns
      const db = await storage.getDB();
      const solutions = db.prepare(`
        SELECT * FROM standard_solutions
        ORDER BY name
      `).all();
      
      res.json(solutions);
    } catch (error) {
      console.error('Error retrieving standard solutions:', error);
      res.status(500).json({ message: 'Failed to retrieve standard solutions' });
    }
  });

  // Get all prepared reagents
  app.get('/api/prepared-reagents', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      // Use direct DB query to get all columns
      const db = await storage.getDB();
      const reagents = db.prepare(`
        SELECT * FROM prepared_reagents
        ORDER BY name
      `).all();
      
      res.json(reagents);
    } catch (error) {
      console.error('Error retrieving prepared reagents:', error);
      res.status(500).json({ message: 'Failed to retrieve prepared reagents' });
    }
  });
  
  // Generate QR code for inventory item
  app.get('/api/qrcode/:type/:id', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      const itemType = req.params.type;
      const itemId = Number(req.params.id);
      
      // Check if item exists
      const allItems = await storage.listInventoryItems();
      const item = allItems.find(i => i.type === itemType && i.id === itemId);
      
      if (!item) {
        return res.status(404).json({ message: 'Item not found' });
      }
      
      // Return QR code data - the frontend will generate the actual QR code
      const qrData = {
        id: item.id,
        type: item.type,
        code: item.code,
        name: item.name,
        url: `/inventory/${item.type}/${item.id}`
      };
      
      res.json(qrData);
    } catch (error) {
      console.error('Error generating QR code:', error);
      res.status(500).json({ message: 'Failed to generate QR code' });
    }
  });
  
  // Record first scan of QR code
  app.post('/api/qrcode/scan/:type/:id', async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      const itemType = req.params.type;
      const itemId = Number(req.params.id);
      const userId = req.user!.id;
      
      // Check if item exists
      const allItems = await storage.listInventoryItems();
      const item = allItems.find(i => i.type === itemType && i.id === itemId);
      
      if (!item) {
        return res.status(404).json({ message: 'Item not found' });
      }
      
      // Check if this is the first scan (no openDate yet)
      if (!item.openDate) {
        // Update the item with open date and opener
        switch (itemType) {
          case 'chemical':
            await storage.updateChemical(itemId, {
              openDate: new Date(),
              opener: userId
            });
            break;
          case 'reference':
            await storage.updateReferenceStandard(itemId, {
              openDate: new Date(),
              opener: userId
            });
            break;
          // Add other types if they support open date tracking
        }
        
        res.json({ 
          message: 'First scan recorded successfully',
          openDate: new Date(),
          openedBy: userId
        });
      } else {
        // Not first scan
        res.json({ 
          message: 'Item already opened',
          openDate: item.openDate,
          openedBy: item.openedBy
        });
      }
    } catch (error) {
      console.error('Error recording scan:', error);
      res.status(500).json({ message: 'Failed to record scan' });
    }
  });
  
  // Import chemicals from CSV file
  app.post('/api/chemicals/import', upload.single('file'), async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: 'Unauthorized' });
    
    try {
      // Check if user has permission to manage chemicals
      const accessCheck = await checkInventoryPermission(req.user!.id, 'chemical');
      if (!accessCheck.hasAccess && !accessCheck.isAdmin) {
        return res.status(403).json({ 
          message: 'Bạn không có quyền quản lý khu vực hóa chất',
          details: 'Chỉ người được phân công quản lý mới có thể thực hiện thao tác này'
        });
      }
      
      if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
      }
      
      const filePath = req.file.path;
      const parser = fs.createReadStream(filePath).pipe(parse({
        columns: true,
        skip_empty_lines: true,
        trim: true
      }));
      
      const chemicals = [];
      let count = 0;
      
      // Sử dụng Map để nhóm các bản ghi theo mã và tên
      const chemicalGroups = new Map();
      
      // Process each row in the CSV file
      for await (const record of parser) {
        // Kiểm tra dữ liệu bắt buộc
        if (!record.name || !record.code) {
          console.log('Skipping record with missing name or code:', record);
          continue; // Bỏ qua dòng thiếu dữ liệu bắt buộc
        }
        
        const name = record.name?.trim();
        const code = record.code?.trim();
        
        // Tạo khóa duy nhất cho mỗi loại hóa chất
        const chemicalKey = `${code}-${name}`;
        
        // Nếu chưa có trong map, tạo một nhóm mới
        if (!chemicalGroups.has(chemicalKey)) {
          chemicalGroups.set(chemicalKey, {
            chemical: {
              name,
              code,
              specification: record.quycach,
              origin: record.xuatxu,
              cas_number: record.cas_number,
              storage_condition: record.storage_condition,
              purity: record.purity,
              sub_code: record.Sub,
              status: record.state || 'active',
              total_in_month: record.totalinmonth,
              inventory: record.inventory,
              created_by: req.user!.id,
              created_at: new Date()
            },
            bottles: []
          });
        }
        
        // Thêm thông tin chai vào nhóm tương ứng
        chemicalGroups.get(chemicalKey).bottles.push({
          bottle_number: record.chaiso,
          batch_number: record.solo,
          concentration: record.hamluong,
          entry_date: record.ngaynhap,
          expiry_date: record.HD,
          open_date: record.ngaymo,
          opener: record.nguoimo,
          delivery_person: record.delivery_man,
          receiver: record.receiver,
          note: record.note,
          status: record.state || 'active',
          created_by: req.user!.id,
          created_at: new Date()
        });
      }
      
      // Import các hóa chất và chai tương ứng
      for (const [key, group] of chemicalGroups.entries()) {
        try {
          // Tìm xem hóa chất đã tồn tại chưa
          const existingChemical = await storage.getChemicalByCode(group.chemical.code);
          
          let chemicalId;
          
          if (existingChemical) {
            // Nếu hóa chất đã tồn tại, sử dụng ID hiện có
            chemicalId = existingChemical.id;
            console.log(`Chemical ${group.chemical.name} (${group.chemical.code}) already exists with ID ${chemicalId}`);
          } else {
            // Tạo mới hóa chất nếu chưa tồn tại
            const newChemical = await storage.createChemical(group.chemical);
            chemicalId = newChemical.id;
            chemicals.push(newChemical);
            count++;
            
            // Log activity for new chemical
            await storage.createActivityLog({
              userId: req.user!.id,
              action: 'import',
              entityType: 'chemical',
              details: {
                chemicalId: newChemical.id,
                chemicalName: newChemical.name,
                chemicalCode: newChemical.code,
                method: 'csv-import'
              }
            });
          }
          
          // Thêm các chai cho hóa chất này
          for (const bottleData of group.bottles) {
            try {
              const bottleInfo = {
                ...bottleData,
                chemical_id: chemicalId
              };
              
              // Thêm chai mới
              await storage.createChemicalBottle(bottleInfo);
            } catch (bottleError) {
              console.error(`Error adding bottle for chemical ${group.chemical.name} (${group.chemical.code}):`, bottleError);
            }
          }
        } catch (error) {
          console.error(`Error processing chemical ${key}:`, error);
        }
      }
      
      // Clean up temporary file
      fs.unlinkSync(filePath);
      
      res.status(201).json({ 
        message: 'Chemicals imported successfully',
        count,
        chemicals
      });
    } catch (error) {
      console.error('Error importing chemicals:', error);
      
      // Clean up temporary file if it exists
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      
      res.status(500).json({ message: 'Failed to import chemicals' });
    }
  });
}