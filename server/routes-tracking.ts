import { Request, Response } from 'express';
import { Express } from 'express';
import { db } from './db-sqlite';
import { and, eq, desc, inArray, like, sql } from 'drizzle-orm';
import { referenceStandardLogs, equipmentLogs, standardSolutions, preparedReagents } from '../shared/schema';
import { allowPublicAccess, isAuthenticated } from './middleware';

export function registerTrackingRoutes(app: Express) {
  // Reference Standard Logs
  app.get('/api/reference-standard-logs', async (req: Request, res: Response) => {
    try {
      const logs = await db.select().from(referenceStandardLogs).orderBy(desc(referenceStandardLogs.createdAt));
      res.json(logs);
    } catch (error) {
      console.error('Error getting reference standard logs:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi lấy dữ liệu chất đối chiếu' });
    }
  });

  app.get('/api/reference-standard-logs/:id', async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const log = await db.select().from(referenceStandardLogs).where(eq(referenceStandardLogs.id, id)).limit(1);
      
      if (log.length === 0) {
        return res.status(404).json({ error: 'Không tìm thấy chất đối chiếu' });
      }
      
      res.json(log[0]);
    } catch (error) {
      console.error('Error getting reference standard log:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi lấy dữ liệu chất đối chiếu' });
    }
  });

  app.post('/api/reference-standard-logs', async (req: Request, res: Response) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ error: 'Chưa đăng nhập' });
      }

      const userId = req.user!.id;
      const newLog = { ...req.body, createdBy: userId };
      
      const result = await db.insert(referenceStandardLogs).values(newLog).returning();
      res.status(201).json(result[0]);
    } catch (error) {
      console.error('Error creating reference standard log:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi tạo dữ liệu chất đối chiếu' });
    }
  });

  app.put('/api/reference-standard-logs/:id', async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      
      const result = await db.update(referenceStandardLogs)
        .set(updates)
        .where(eq(referenceStandardLogs.id, id))
        .returning();
      
      if (result.length === 0) {
        return res.status(404).json({ error: 'Không tìm thấy chất đối chiếu' });
      }
      
      res.json(result[0]);
    } catch (error) {
      console.error('Error updating reference standard log:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi cập nhật dữ liệu chất đối chiếu' });
    }
  });

  app.delete('/api/reference-standard-logs/:id', async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      
      await db.delete(referenceStandardLogs).where(eq(referenceStandardLogs.id, id));
      
      res.json({ success: true, message: 'Đã xóa chất đối chiếu' });
    } catch (error) {
      console.error('Error deleting reference standard log:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi xóa dữ liệu chất đối chiếu' });
    }
  });

  // Equipment Logs
  app.get('/api/equipment-logs', async (req: Request, res: Response) => {
    try {
      const logs = await db.select().from(equipmentLogs).orderBy(desc(equipmentLogs.createdAt));
      res.json(logs);
    } catch (error) {
      console.error('Error getting equipment logs:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi lấy dữ liệu thiết bị' });
    }
  });

  app.get('/api/equipment-logs/:id', async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const log = await db.select().from(equipmentLogs).where(eq(equipmentLogs.id, id)).limit(1);
      
      if (log.length === 0) {
        return res.status(404).json({ error: 'Không tìm thấy thiết bị' });
      }
      
      res.json(log[0]);
    } catch (error) {
      console.error('Error getting equipment log:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi lấy dữ liệu thiết bị' });
    }
  });

  app.post('/api/equipment-logs', async (req: Request, res: Response) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ error: 'Chưa đăng nhập' });
      }

      const userId = req.user!.id;
      const newLog = { ...req.body, createdBy: userId };
      
      const result = await db.insert(equipmentLogs).values(newLog).returning();
      res.status(201).json(result[0]);
    } catch (error) {
      console.error('Error creating equipment log:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi tạo dữ liệu thiết bị' });
    }
  });

  app.put('/api/equipment-logs/:id', async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      
      const result = await db.update(equipmentLogs)
        .set(updates)
        .where(eq(equipmentLogs.id, id))
        .returning();
      
      if (result.length === 0) {
        return res.status(404).json({ error: 'Không tìm thấy thiết bị' });
      }
      
      res.json(result[0]);
    } catch (error) {
      console.error('Error updating equipment log:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi cập nhật dữ liệu thiết bị' });
    }
  });

  app.delete('/api/equipment-logs/:id', async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      
      await db.delete(equipmentLogs).where(eq(equipmentLogs.id, id));
      
      res.json({ success: true, message: 'Đã xóa thiết bị' });
    } catch (error) {
      console.error('Error deleting equipment log:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi xóa dữ liệu thiết bị' });
    }
  });

  // Standard Solutions - Lấy danh sách dung dịch chính (chỉ hiển thị một dung dịch cho mỗi code)
  app.get('/api/standard-solutions', allowPublicAccess, async (req: Request, res: Response) => {
    try {
      // Sử dụng SQL trực tiếp để nhóm theo code và lấy bản ghi mới nhất cho mỗi dung dịch
      // For SQLite, use a simpler approach
      const solutions = await db.select().from(standardSolutions);
      
      // Group by code and keep only the latest id
      const latestSolutions = Object.values(
        solutions.reduce((acc: Record<string, any>, solution) => {
          if (!acc[solution.code] || acc[solution.code].id < solution.id) {
            acc[solution.code] = solution;
          }
          return acc;
        }, {})
      );
      res.json(latestSolutions);
    } catch (error) {
      console.error('Error getting standard solutions:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi lấy dữ liệu dung dịch chuẩn' });
    }
  });

  app.get('/api/standard-solutions/:id', allowPublicAccess, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const solution = await db.select().from(standardSolutions).where(eq(standardSolutions.id, id)).limit(1);
      
      if (solution.length === 0) {
        return res.status(404).json({ error: 'Không tìm thấy dung dịch chuẩn' });
      }
      
      res.json(solution[0]);
    } catch (error) {
      console.error('Error getting standard solution:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi lấy dữ liệu dung dịch chuẩn' });
    }
  });
  
  // Lấy lịch sử pha chế cho một mã dung dịch cụ thể
  app.get('/api/standard-solutions/:id/batches', allowPublicAccess, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      
      // Đầu tiên lấy dung dịch gốc để biết code
      const solution = await db.select().from(standardSolutions).where(eq(standardSolutions.id, id)).limit(1);
      
      if (solution.length === 0) {
        return res.status(404).json({ error: 'Không tìm thấy dung dịch chuẩn' });
      }
      
      const code = solution[0].code;
      
      // Sau đó lấy tất cả các dung dịch có cùng code, sắp xếp theo thời gian pha chế
      const batches = await db.select()
        .from(standardSolutions)
        .where(eq(standardSolutions.code, code))
        .orderBy(desc(standardSolutions.createdAt));
      
      res.json(batches);
    } catch (error) {
      console.error('Error getting standard solution batches:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi lấy lịch sử pha chế dung dịch chuẩn' });
    }
  });

  app.post('/api/standard-solutions', async (req: Request, res: Response) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ error: 'Chưa đăng nhập' });
      }

      const userId = req.user!.id;
      const newSolution = { ...req.body, createdBy: userId };
      
      const result = await db.insert(standardSolutions).values(newSolution).returning();
      res.status(201).json(result[0]);
    } catch (error) {
      console.error('Error creating standard solution:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi tạo dữ liệu dung dịch chuẩn' });
    }
  });

  app.put('/api/standard-solutions/:id', async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      
      const result = await db.update(standardSolutions)
        .set(updates)
        .where(eq(standardSolutions.id, id))
        .returning();
      
      if (result.length === 0) {
        return res.status(404).json({ error: 'Không tìm thấy dung dịch chuẩn' });
      }
      
      res.json(result[0]);
    } catch (error) {
      console.error('Error updating standard solution:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi cập nhật dữ liệu dung dịch chuẩn' });
    }
  });

  app.delete('/api/standard-solutions/:id', async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      
      await db.delete(standardSolutions).where(eq(standardSolutions.id, id));
      
      res.json({ success: true, message: 'Đã xóa dung dịch chuẩn' });
    } catch (error) {
      console.error('Error deleting standard solution:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi xóa dữ liệu dung dịch chuẩn' });
    }
  });

  // Prepared Reagents - Lấy danh sách thuốc thử duy nhất (chỉ hiển thị một thuốc thử cho mỗi code)
  app.get('/api/prepared-reagents', allowPublicAccess, async (req: Request, res: Response) => {
    try {
      // For SQLite, use a simpler approach
      const reagents = await db.select().from(preparedReagents);
      
      // Group by code and keep only the latest id
      const latestReagents = Object.values(
        reagents.reduce((acc: Record<string, any>, reagent) => {
          if (!acc[reagent.code] || acc[reagent.code].id < reagent.id) {
            acc[reagent.code] = reagent;
          }
          return acc;
        }, {})
      );
      res.json(latestReagents);
    } catch (error) {
      console.error('Error getting prepared reagents:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi lấy dữ liệu thuốc thử pha sẵn' });
    }
  });

  app.get('/api/prepared-reagents/:id', allowPublicAccess, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const reagent = await db.select().from(preparedReagents).where(eq(preparedReagents.id, id)).limit(1);
      
      if (reagent.length === 0) {
        return res.status(404).json({ error: 'Không tìm thấy thuốc thử pha sẵn' });
      }
      
      res.json(reagent[0]);
    } catch (error) {
      console.error('Error getting prepared reagent:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi lấy dữ liệu thuốc thử pha sẵn' });
    }
  });
  
  // Lấy lịch sử pha chế cho một mã thuốc thử pha sẵn cụ thể
  app.get('/api/prepared-reagents/:id/batches', allowPublicAccess, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      
      // Đầu tiên lấy thuốc thử gốc để biết code
      const reagent = await db.select().from(preparedReagents).where(eq(preparedReagents.id, id)).limit(1);
      
      if (reagent.length === 0) {
        return res.status(404).json({ error: 'Không tìm thấy thuốc thử pha sẵn' });
      }
      
      const code = reagent[0].code;
      
      // Sau đó lấy tất cả các thuốc thử có cùng code, sắp xếp theo thời gian tạo
      const batches = await db.select()
        .from(preparedReagents)
        .where(eq(preparedReagents.code, code))
        .orderBy(desc(preparedReagents.createdAt));
      
      res.json(batches);
    } catch (error) {
      console.error('Error getting prepared reagent batches:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi lấy lịch sử pha chế thuốc thử pha sẵn' });
    }
  });

  app.post('/api/prepared-reagents', async (req: Request, res: Response) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ error: 'Chưa đăng nhập' });
      }

      const userId = req.user!.id;
      const newReagent = { ...req.body, createdBy: userId };
      
      const result = await db.insert(preparedReagents).values(newReagent).returning();
      res.status(201).json(result[0]);
    } catch (error) {
      console.error('Error creating prepared reagent:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi tạo dữ liệu thuốc thử pha sẵn' });
    }
  });

  app.put('/api/prepared-reagents/:id', async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      
      const result = await db.update(preparedReagents)
        .set(updates)
        .where(eq(preparedReagents.id, id))
        .returning();
      
      if (result.length === 0) {
        return res.status(404).json({ error: 'Không tìm thấy thuốc thử pha sẵn' });
      }
      
      res.json(result[0]);
    } catch (error) {
      console.error('Error updating prepared reagent:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi cập nhật dữ liệu thuốc thử pha sẵn' });
    }
  });

  app.delete('/api/prepared-reagents/:id', async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      
      await db.delete(preparedReagents).where(eq(preparedReagents.id, id));
      
      res.json({ success: true, message: 'Đã xóa thuốc thử pha sẵn' });
    } catch (error) {
      console.error('Error deleting prepared reagent:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi xóa dữ liệu thuốc thử pha sẵn' });
    }
  });

  // Import/Export API for all types
  app.post('/api/import/:type', async (req: Request, res: Response) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ error: 'Chưa đăng nhập' });
      }

      const userId = req.user!.id;
      const { type } = req.params;
      const { data } = req.body;

      if (!Array.isArray(data) || data.length === 0) {
        return res.status(400).json({ error: 'Dữ liệu không hợp lệ' });
      }

      let table;
      switch(type) {
        case 'reference-standard-logs':
          table = referenceStandardLogs;
          break;
        case 'equipment-logs':
          table = equipmentLogs;
          break;
        case 'standard-solutions':
          table = standardSolutions;
          break;
        case 'prepared-reagents':
          table = preparedReagents;
          break;
        default:
          return res.status(400).json({ error: 'Loại dữ liệu không hợp lệ' });
      }

      // Add createdBy to all items
      const itemsWithCreatedBy = data.map(item => ({
        ...item,
        createdBy: userId
      }));

      const result = await db.insert(table).values(itemsWithCreatedBy).returning();
      
      res.status(201).json({
        success: true,
        message: `Đã nhập ${result.length} bản ghi`,
        items: result
      });
    } catch (error) {
      console.error('Error importing data:', error);
      res.status(500).json({ error: 'Đã xảy ra lỗi khi nhập dữ liệu' });
    }
  });
}