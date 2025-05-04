import { Express, Request, Response } from "express";
import { z } from "zod";
import { storage } from "./storage";
import { createInsertSchema } from "drizzle-zod";
import { productionBatches } from "../shared/schema";

const insertBatchSchema = createInsertSchema(productionBatches).omit({ id: true, createdAt: true });

export function registerBatchRoutes(app: Express) {
  // Lấy danh sách lô sản xuất theo công thức
  app.get("/api/formulations/:id/batches", async (req: Request, res: Response) => {
    try {
      const formulationId = parseInt(req.params.id);
      if (isNaN(formulationId)) {
        return res.status(400).json({ error: "ID công thức không hợp lệ" });
      }

      const batches = await storage.getBatchesByFormulation(formulationId);
      return res.json(batches);
    } catch (error) {
      console.error("Lỗi khi lấy danh sách lô sản xuất:", error);
      return res.status(500).json({ error: "Không thể lấy danh sách lô sản xuất" });
    }
  });

  // Lấy chi tiết lô sản xuất
  app.get("/api/batches/:id", async (req: Request, res: Response) => {
    try {
      const batchId = parseInt(req.params.id);
      if (isNaN(batchId)) {
        return res.status(400).json({ error: "ID lô sản xuất không hợp lệ" });
      }

      const batch = await storage.getProductionBatch(batchId);
      if (!batch) {
        return res.status(404).json({ error: "Không tìm thấy lô sản xuất" });
      }

      return res.json(batch);
    } catch (error) {
      console.error("Lỗi khi lấy thông tin lô sản xuất:", error);
      return res.status(500).json({ error: "Không thể lấy thông tin lô sản xuất" });
    }
  });

  // Tạo lô sản xuất mới
  app.post("/api/batches", async (req: Request, res: Response) => {
    try {
      const user = req.user as { id: number } | undefined;
      if (!user) {
        return res.status(401).json({ error: "Chưa đăng nhập" });
      }

      const validatedData = insertBatchSchema.parse({
        ...req.body,
        createdBy: user.id
      });

      const newBatch = await storage.createProductionBatch(validatedData);
      
      // Log hoạt động
      await storage.createActivityLog({
        userId: user.id,
        action: "create",
        entityType: "production_batch",
        details: { 
          batchNumber: validatedData.batchNumber,
          formulationId: validatedData.formulationId
        }
      });

      return res.status(201).json(newBatch);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          error: "Dữ liệu không hợp lệ", 
          details: error.errors 
        });
      }
      
      console.error("Lỗi khi tạo lô sản xuất:", error);
      return res.status(500).json({ error: "Không thể tạo lô sản xuất" });
    }
  });

  // Cập nhật lô sản xuất
  app.put("/api/batches/:id", async (req: Request, res: Response) => {
    try {
      const user = req.user as { id: number } | undefined;
      if (!user) {
        return res.status(401).json({ error: "Chưa đăng nhập" });
      }

      const batchId = parseInt(req.params.id);
      if (isNaN(batchId)) {
        return res.status(400).json({ error: "ID lô sản xuất không hợp lệ" });
      }

      // Kiểm tra xem lô sản xuất có tồn tại không
      const existingBatch = await storage.getProductionBatch(batchId);
      if (!existingBatch) {
        return res.status(404).json({ error: "Không tìm thấy lô sản xuất" });
      }

      // Validate dữ liệu cập nhật
      const updateSchema = createInsertSchema(productionBatches)
        .omit({ id: true, createdAt: true, createdBy: true })
        .partial();

      const validatedData = updateSchema.parse(req.body);

      // Cập nhật lô sản xuất
      const updatedBatch = await storage.updateProductionBatch(batchId, validatedData);

      // Log hoạt động
      await storage.createActivityLog({
        userId: user.id,
        action: "update",
        entityType: "production_batch",
        details: { 
          batchId,
          changes: validatedData,
          reason: req.body.auditReason || "Cập nhật thông tin lô"
        }
      });

      return res.json(updatedBatch);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          error: "Dữ liệu không hợp lệ", 
          details: error.errors 
        });
      }

      console.error("Lỗi khi cập nhật lô sản xuất:", error);
      return res.status(500).json({ error: "Không thể cập nhật lô sản xuất" });
    }
  });

  // Lấy danh sách tất cả các lô sản xuất
  app.get("/api/batches", async (_req: Request, res: Response) => {
    try {
      const batches = await storage.listProductionBatches();
      return res.json(batches);
    } catch (error) {
      console.error("Lỗi khi lấy danh sách lô sản xuất:", error);
      return res.status(500).json({ error: "Không thể lấy danh sách lô sản xuất" });
    }
  });
}