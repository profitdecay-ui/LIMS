import { Express, Request, Response } from 'express';
import { isAuthenticated, isAdmin, isResearcher } from './middleware';
import { SQLiteStorage } from './sqlite-storage';
import { IStorage } from './storage';

export function registerStandardsRoutes(app: Express, storage: IStorage) {
  // API cho trang so sánh tiêu chuẩn của các sản phẩm
  app.get('/api/standards/comparison', isAuthenticated, async (req: Request, res: Response) => {
    try {
      // Lấy danh sách tất cả tiêu chuẩn
      const standards = await storage.listStandards();
      
      // Nếu có query parameter productId, lọc theo sản phẩm
      const productId = req.query.productId ? parseInt(req.query.productId as string) : null;
      
      if (productId) {
        const filteredStandards = standards.filter(std => std.productId === productId);
        res.json(filteredStandards);
      } else {
        // Nếu không có productId, trả về tất cả tiêu chuẩn
        res.json(standards);
      }
    } catch (error) {
      console.error('Error fetching standards for comparison:', error);
      res.status(500).json({ message: 'Error fetching standards for comparison', error });
    }
  });

  // API cho trang so sánh tiêu chuẩn theo sản phẩm
  app.get('/api/standards/product/:id/comparison', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const productId = parseInt(req.params.id);
      
      if (isNaN(productId)) {
        return res.status(400).json({ message: 'Invalid product ID' });
      }
      
      // Lấy thông tin sản phẩm
      const product = await storage.getProduct(productId);
      
      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }
      
      // Lấy danh sách tiêu chuẩn của sản phẩm
      const standards = await storage.getStandardsByProduct(productId);
      
      // Lấy danh sách tài liệu cho mỗi tiêu chuẩn
      const standardsWithDocuments = await Promise.all(
        standards.map(async (standard) => {
          // Đây là giả định rằng Storage có một phương thức để lấy tài liệu của tiêu chuẩn
          // Nếu không có phương thức này, bạn cần tạo nó hoặc điều chỉnh phần code này
          try {
            const documents = await storage.getStandardDocuments?.(standard.id) || [];
            return { ...standard, documents };
          } catch (e) {
            console.error(`Error fetching documents for standard ${standard.id}:`, e);
            return { ...standard, documents: [] };
          }
        })
      );
      
      res.json({
        product,
        standards: standardsWithDocuments,
      });
    } catch (error) {
      console.error('Error fetching product comparison data:', error);
      res.status(500).json({ message: 'Error fetching product comparison data', error });
    }
  });

  // Lấy tất cả tiêu chuẩn
  app.get('/api/standards', isAuthenticated, async (_req: Request, res: Response) => {
    try {
      const standards = await storage.listStandards();
      res.json(standards);
    } catch (error) {
      console.error('Error fetching standards:', error);
      res.status(500).json({ message: 'Error fetching standards', error });
    }
  });

  // Lấy chi tiết một tiêu chuẩn
  app.get('/api/standards/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const standard = await storage.getStandard(id);
      
      if (!standard) {
        return res.status(404).json({ message: 'Standard not found' });
      }
      
      // Nếu có productId, lấy thông tin sản phẩm
      if (standard.productId) {
        const product = await storage.getProduct(standard.productId);
        if (product) {
          (standard as any).product = product;
        }
      }
      
      // Kiểm tra nếu có testMethods trong storage
      if (storage instanceof SQLiteStorage) {
        try {
          const testMethods = await (storage as SQLiteStorage).getTestMethodsByStandard(id);
          if (testMethods && testMethods.length > 0) {
            (standard as any).testMethods = testMethods;
          }
        } catch (error) {
          console.error('Error fetching test methods:', error);
          // Không trả về lỗi, vẫn tiếp tục gửi standard mà không có test methods
        }
      }
      
      res.json(standard);
    } catch (error) {
      console.error('Error fetching standard:', error);
      res.status(500).json({ message: 'Error fetching standard', error });
    }
  });

  // Tạo tiêu chuẩn mới
  app.post('/api/standards', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const standardData = {
        ...req.body,
        createdBy: req.user?.id // Thêm ID của người dùng đăng nhập
      };
      
      // Nếu không có createdBy, sử dụng ID mặc định là 1 (admin)
      if (!standardData.createdBy) {
        standardData.createdBy = 1;
      }
      
      // Xử lý formulationIds nếu có
      const formulationIds = standardData.formulationIds || [];
      delete standardData.formulationIds;
      
      // Xử lý testMethods nếu có
      const testMethods = standardData.testMethods || [];
      delete standardData.testMethods;
      
      const newStandard = await storage.createStandard(standardData);
      
      // Nếu có formulationIds, lưu vào bảng liên kết
      if (formulationIds.length > 0 && storage instanceof SQLiteStorage) {
        await Promise.all(
          formulationIds.map(async (formulationId: number) => {
            try {
              await (storage as SQLiteStorage).linkStandardToFormulation(newStandard.id, formulationId);
            } catch (linkError) {
              console.error(`Error linking standard to formulation ${formulationId}:`, linkError);
              // không làm gián đoạn quy trình tạo standard
            }
          })
        );
      }
      
      // Nếu có testMethods, lưu vào bảng test_methods
      if (testMethods.length > 0 && storage instanceof SQLiteStorage) {
        await Promise.all(
          testMethods.map(async (method: any) => {
            try {
              const methodData = {
                standardId: newStandard.id,
                name: method.name,
                requirements: method.requirements || '',
                details: method.details || '',
              };
              await (storage as SQLiteStorage).createTestMethod(methodData);
            } catch (methodError) {
              console.error(`Error creating test method ${method.name}:`, methodError);
              // không làm gián đoạn quy trình tạo standard
            }
          })
        );
      }
      
      res.status(201).json(newStandard);
    } catch (error) {
      console.error('Error creating standard:', error);
      res.status(500).json({ message: 'Error creating standard', error });
    }
  });

  // Cập nhật tiêu chuẩn
  app.put('/api/standards/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const standardData = req.body;
      
      // Xử lý formulationIds nếu có
      const formulationIds = standardData.formulationIds || [];
      delete standardData.formulationIds;
      
      // Xử lý testMethods nếu có
      const testMethods = standardData.testMethods || [];
      delete standardData.testMethods;
      
      const updatedStandard = await storage.updateStandard(id, standardData);
      
      if (!updatedStandard) {
        return res.status(404).json({ message: 'Standard not found' });
      }
      
      // Nếu có formulationIds, cập nhật bảng liên kết
      if (formulationIds.length > 0 && storage instanceof SQLiteStorage) {
        // Trước tiên, xóa tất cả liên kết hiện tại
        await (storage as SQLiteStorage).unlinkAllFormulationsFromStandard(id);
        
        // Sau đó thêm các liên kết mới
        await Promise.all(
          formulationIds.map(async (formulationId: number) => {
            try {
              await (storage as SQLiteStorage).linkStandardToFormulation(id, formulationId);
            } catch (linkError) {
              console.error(`Error linking standard to formulation ${formulationId}:`, linkError);
              // không làm gián đoạn quy trình cập nhật
            }
          })
        );
      }
      
      // Nếu có testMethods, cập nhật bảng test_methods
      if (testMethods.length > 0 && storage instanceof SQLiteStorage) {
        // Trước tiên, xóa tất cả test methods hiện tại
        await (storage as SQLiteStorage).deleteTestMethodsByStandard(id);
        
        // Sau đó thêm test methods mới
        await Promise.all(
          testMethods.map(async (method: any) => {
            try {
              const methodData = {
                standardId: id,
                name: method.name,
                requirements: method.requirements || '',
                details: method.details || '',
              };
              await (storage as SQLiteStorage).createTestMethod(methodData);
            } catch (methodError) {
              console.error(`Error creating test method ${method.name}:`, methodError);
              // không làm gián đoạn quy trình cập nhật
            }
          })
        );
      }
      
      res.json(updatedStandard);
    } catch (error) {
      console.error('Error updating standard:', error);
      res.status(500).json({ message: 'Error updating standard', error });
    }
  });

  // Xóa tiêu chuẩn
  app.delete('/api/standards/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      
      // Nếu có SQLiteStorage, xóa test methods trước
      if (storage instanceof SQLiteStorage) {
        await (storage as SQLiteStorage).deleteTestMethodsByStandard(id);
        await (storage as SQLiteStorage).unlinkAllFormulationsFromStandard(id);
      }
      
      await storage.deleteStandard(id);
      res.json({ message: 'Standard deleted successfully' });
    } catch (error) {
      console.error('Error deleting standard:', error);
      res.status(500).json({ message: 'Error deleting standard', error });
    }
  });

  // Lấy tất cả tiêu chuẩn cho một sản phẩm
  app.get('/api/products/:id/standards', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const productId = parseInt(req.params.id);
      const standards = await storage.getStandardsByProduct(productId);
      res.json(standards);
    } catch (error) {
      console.error('Error fetching standards for product:', error);
      res.status(500).json({ message: 'Error fetching standards for product', error });
    }
  });
  
  // Lấy tất cả test methods cho một tiêu chuẩn
  app.get('/api/standards/:id/methods', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const standardId = parseInt(req.params.id);
      
      if (storage instanceof SQLiteStorage) {
        const methods = await (storage as SQLiteStorage).getTestMethodsByStandard(standardId);
        res.json(methods);
      } else {
        res.status(501).json({ message: 'Test methods not supported with current storage' });
      }
    } catch (error) {
      console.error('Error fetching test methods:', error);
      res.status(500).json({ message: 'Error fetching test methods', error });
    }
  });
  

  
  // Tạo test method mới
  app.post('/api/standards/:id/methods', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const standardId = parseInt(req.params.id);
      const methodData = {
        ...req.body,
        standardId
      };
      
      if (storage instanceof SQLiteStorage) {
        const newMethod = await (storage as SQLiteStorage).createTestMethod(methodData);
        res.status(201).json(newMethod);
      } else {
        res.status(501).json({ message: 'Test methods not supported with current storage' });
      }
    } catch (error) {
      console.error('Error creating test method:', error);
      res.status(500).json({ message: 'Error creating test method', error });
    }
  });
  
  // Cập nhật test method
  app.put('/api/test-methods/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const methodId = parseInt(req.params.id);
      const methodData = req.body;
      
      if (storage instanceof SQLiteStorage) {
        const updatedMethod = await (storage as SQLiteStorage).updateTestMethod(methodId, methodData);
        if (!updatedMethod) {
          return res.status(404).json({ message: 'Test method not found' });
        }
        res.json(updatedMethod);
      } else {
        res.status(501).json({ message: 'Test methods not supported with current storage' });
      }
    } catch (error) {
      console.error('Error updating test method:', error);
      res.status(500).json({ message: 'Error updating test method', error });
    }
  });
  
  // Xóa test method
  app.delete('/api/test-methods/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const methodId = parseInt(req.params.id);
      
      if (storage instanceof SQLiteStorage) {
        await (storage as SQLiteStorage).deleteTestMethod(methodId);
        res.json({ message: 'Test method deleted successfully' });
      } else {
        res.status(501).json({ message: 'Test methods not supported with current storage' });
      }
    } catch (error) {
      console.error('Error deleting test method:', error);
      res.status(500).json({ message: 'Error deleting test method', error });
    }
  });
}