import { Express, Request, Response } from 'express';
import { storage } from './storage';
import { allowPublicAccess } from './middleware';

export function registerChemicalBottlesRoutes(app: Express) {
  // Get all chemical bottles
  app.get('/api/chemical-bottles', allowPublicAccess, async (req: Request, res: Response) => {
    try {
      // Use direct DB query to get all bottles with chemical info joined
      const db = await storage.getDB();
      const bottles = db.prepare(`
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
          cb.status as state,
          cb.initial_amount,
          cb.unit,
          cb.remaining_amount
        FROM chemical_bottles cb
        JOIN chemicals c ON cb.chemical_id = c.id
        ORDER BY c.name, cb.bottle_number
      `).all();
      
      res.json({ data: bottles });
    } catch (error) {
      console.error('Error retrieving chemical bottles:', error);
      res.status(500).json({ message: 'Failed to retrieve chemical bottles' });
    }
  });
  
  // Get a specific chemical bottle by ID
  app.get('/api/chemical-bottles/:id', allowPublicAccess, async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const db = await storage.getDB();
      const bottle = db.prepare(`
        SELECT * FROM chemical_bottles WHERE id = ?
      `).get(id);
      
      if (!bottle) {
        return res.status(404).json({ message: 'Chai hóa chất không tồn tại' });
      }
      
      res.json(bottle);
    } catch (error) {
      console.error('Error retrieving chemical bottle:', error);
      res.status(500).json({ message: 'Failed to retrieve chemical bottle' });
    }
  });
  
  // Create a new chemical bottle
  app.post('/api/chemical-bottles', async (req: Request, res: Response) => {
    try {
      const bottleData = req.body;
      
      // Validate required fields
      if (!bottleData.name || !bottleData.code || !bottleData.chaiso) {
        return res.status(400).json({ message: 'Name, code, and bottle number are required' });
      }
      
      const db = await storage.getDB();
      
      // Check if the table exists
      const tableExists = db.prepare(`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name='chemical_bottles'
      `).get();
      
      if (!tableExists) {
        // Create the chemical_bottles table if it doesn't exist
        db.prepare(`
          CREATE TABLE chemical_bottles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            code TEXT NOT NULL,
            ngaynhap TEXT,
            quycach TEXT,
            xuatxu TEXT,
            solo TEXT,
            hamluong TEXT,
            hansd TEXT,
            nguoigiaohang TEXT,
            nguoinhan TEXT,
            chaiso TEXT NOT NULL,
            ngaymo TEXT,
            nguoimo TEXT,
            state TEXT DEFAULT 'Còn hạn',
            note TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          )
        `).run();
        console.log('Created chemical_bottles table');
      }
      
      // Check if the bottle with same name and number already exists
      const existingBottle = db.prepare(`
        SELECT * FROM chemical_bottles 
        WHERE name = ? AND chaiso = ?
      `).get(bottleData.name, bottleData.chaiso);
      
      if (existingBottle) {
        return res.status(400).json({ message: 'A bottle with this name and number already exists' });
      }
      
      // Insert the new bottle
      const result = db.prepare(`
        INSERT INTO chemical_bottles (
          name, code, ngaynhap, quycach, xuatxu, solo,
          hamluong, hansd, nguoigiaohang, nguoinhan, chaiso,
          ngaymo, nguoimo, state, note, initial_amount, unit, remaining_amount
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        bottleData.name,
        bottleData.code,
        bottleData.ngaynhap || null,
        bottleData.quycach || null,
        bottleData.xuatxu || null,
        bottleData.solo || null,
        bottleData.hamluong || null,
        bottleData.hansd || null,
        bottleData.nguoigiaohang || null,
        bottleData.nguoinhan || null,
        bottleData.chaiso,
        bottleData.ngaymo || null,
        bottleData.nguoimo || null,
        bottleData.state || 'Còn hạn',
        bottleData.note || null,
        bottleData.initial_amount || null,
        bottleData.unit || null,
        bottleData.initial_amount || null // Initially, remaining amount is the same as initial amount
      );
      
      const newBottle = {
        id: result.lastInsertRowid,
        ...bottleData
      };
      
      res.status(201).json(newBottle);
    } catch (error) {
      console.error('Error creating chemical bottle:', error);
      res.status(500).json({ message: 'Failed to create chemical bottle' });
    }
  });
  
  // Update a chemical bottle
  app.put('/api/chemical-bottles/:id', async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const updates = req.body;
      
      const db = await storage.getDB();
      
      // Check if the bottle exists
      const existingBottle = db.prepare(`
        SELECT * FROM chemical_bottles WHERE id = ?
      `).get(id);
      
      if (!existingBottle) {
        return res.status(404).json({ message: 'Chemical bottle not found' });
      }
      
      // Update the bottle
      db.prepare(`
        UPDATE chemical_bottles SET
          name = ?,
          code = ?,
          ngaynhap = ?,
          quycach = ?,
          xuatxu = ?,
          solo = ?,
          hamluong = ?,
          hansd = ?,
          nguoigiaohang = ?,
          nguoinhan = ?,
          chaiso = ?,
          ngaymo = ?,
          nguoimo = ?,
          state = ?,
          note = ?,
          initial_amount = ?,
          unit = ?,
          remaining_amount = ?
        WHERE id = ?
      `).run(
        updates.name,
        updates.code,
        updates.ngaynhap || null,
        updates.quycach || null,
        updates.xuatxu || null,
        updates.solo || null,
        updates.hamluong || null,
        updates.hansd || null,
        updates.nguoigiaohang || null,
        updates.nguoinhan || null,
        updates.chaiso,
        updates.ngaymo || null,
        updates.nguoimo || null,
        updates.state || 'Còn hạn',
        updates.note || null,
        updates.initial_amount || null,
        updates.unit || null,
        updates.remaining_amount || updates.initial_amount || null,
        id
      );
      
      const updatedBottle = {
        id,
        ...updates
      };
      
      res.json(updatedBottle);
    } catch (error) {
      console.error('Error updating chemical bottle:', error);
      res.status(500).json({ message: 'Failed to update chemical bottle' });
    }
  });
  
  // Delete a chemical bottle
  app.delete('/api/chemical-bottles/:id', async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      
      const db = await storage.getDB();
      
      // Check if the bottle exists
      const existingBottle = db.prepare(`
        SELECT * FROM chemical_bottles WHERE id = ?
      `).get(id);
      
      if (!existingBottle) {
        return res.status(404).json({ message: 'Chemical bottle not found' });
      }
      
      // Delete the bottle
      db.prepare(`
        DELETE FROM chemical_bottles WHERE id = ?
      `).run(id);
      
      res.json({ message: 'Chemical bottle deleted successfully' });
    } catch (error) {
      console.error('Error deleting chemical bottle:', error);
      res.status(500).json({ message: 'Failed to delete chemical bottle' });
    }
  });
  
  // Get usage history for a chemical bottle
  app.get('/api/chemical-bottles/:id/usage', allowPublicAccess, async (req: Request, res: Response) => {
    try {
      const bottleId = Number(req.params.id);
      
      const db = await storage.getDB();
      
      // Check if the bottle exists
      const bottle = db.prepare(`
        SELECT * FROM chemical_bottles WHERE id = ?
      `).get(bottleId);
      
      if (!bottle) {
        return res.status(404).json({ message: 'Chemical bottle not found' });
      }
      
      // Check if the bottle_usage table exists
      const tableExists = db.prepare(`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name='bottle_usage'
      `).get();
      
      if (!tableExists) {
        // If table doesn't exist, return empty usage data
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
  
  // Add usage record for a chemical bottle
  app.post('/api/chemical-bottles/:id/usage', async (req: Request, res: Response) => {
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
      
      // Check if the bottle exists
      const bottle = db.prepare(`
        SELECT * FROM chemical_bottles WHERE id = ?
      `).get(bottleId);
      
      if (!bottle) {
        return res.status(404).json({ message: 'Chemical bottle not found' });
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
      
      // Update the remaining amount if initial_amount is set
      if (bottle.initial_amount !== null && usageData.amount) {
        const usedAmount = parseFloat(usageData.amount);
        const currentRemaining = bottle.remaining_amount !== null ? 
          bottle.remaining_amount : bottle.initial_amount;
          
        if (!isNaN(usedAmount) && !isNaN(currentRemaining)) {
          const newRemainingAmount = Math.max(0, currentRemaining - usedAmount);
          
          // Update the bottle's remaining amount
          db.prepare(`
            UPDATE chemical_bottles 
            SET remaining_amount = ? 
            WHERE id = ?
          `).run(newRemainingAmount, bottleId);
        }
      }
      
      const newUsage = {
        id: result.lastInsertRowid,
        bottle_id: bottleId,
        ...usageData
      };
      
      res.status(201).json(newUsage);
    } catch (error) {
      console.error('Error recording bottle usage:', error);
      res.status(500).json({ message: 'Failed to record bottle usage' });
    }
  });
}