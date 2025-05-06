import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import { z } from "zod";
import { registerAdminDashboardRoutes } from "./routes-admin-dashboard";
import { registerFormulationRoutes } from "./routes-formulation";
import { registerBatchRoutes } from "./routes-batch";
import { stabilityRouter } from "./routes-stability";
import { registerStandardsRoutes } from "./routes-standards";
import { registerInventoryRoutes } from "./routes-inventory";
import { registerInventoryAssignmentRoutes } from "./routes-inventory-assignments";
import { registerTrackingRoutes } from "./routes-tracking";
import { registerBottleTrackingRoutes } from "./routes-bottle-tracking";
import { registerTestAssignmentsRoutes } from "./routes-test-assignments";
import { registerTestResultsRoutes } from "./routes-test-results";
import { registerTestRequestsRoutes } from "./routes-test-requests";
import { registerDocumentAnalysisRoutes } from "./routes-document-analysis-regex";
import { registerPythonNlpRoutes } from "./routes-python-nlp";
import { registerStandardDocumentRoutes } from "./routes-standard-documents";
import { registerDocumentContentRoutes } from "./routes-document-content";
import { registerStandardsComparisonRoutes } from "./routes-standards-comparison";
import bcrypt from "bcrypt";
import { 
  insertUserSchema, 
  insertProductSchema, 
  insertStandardSchema,
  insertInventoryItemSchema, 
  insertTestRequestSchema,
  insertTestAssignmentSchema, 
  insertTestResultSchema,
  insertFormulationSchema,
  insertFormulationIngredientSchema,
  insertActiveIngredientSchema,
  insertProductActiveIngredientSchema,
  insertProductionBatchSchema
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Set up authentication routes
  setupAuth(app);
  
  // Set up admin dashboard routes
  registerAdminDashboardRoutes(app);
  
  // Set up formulation routes
  registerFormulationRoutes(app);
  
  // Set up batch routes
  registerBatchRoutes(app);
  
  // Set up stability routes
  app.use('/api/stability', stabilityRouter);
  
  // Set up standards routes
  registerStandardsRoutes(app, storage);
  
  // Set up inventory routes
  registerInventoryRoutes(app);
  
  // Set up inventory assignment routes
  registerInventoryAssignmentRoutes(app, storage);
  
  // Set up tracking routes
  registerTrackingRoutes(app);
  console.log('Tracking routes registered');
  
  // Set up bottle tracking routes
  registerBottleTrackingRoutes(app);
  console.log('Bottle tracking routes registered');
  
  // Set up test assignments routes
  registerTestAssignmentsRoutes(app);
  console.log('Test assignments routes registered');
  
  // Set up test results routes
  registerTestResultsRoutes(app);
  console.log('Test results routes registered');
  
  // Set up test requests routes
  registerTestRequestsRoutes(app);
  console.log('Test requests routes registered');
  
  // Set up document analysis routes
  registerDocumentAnalysisRoutes(app);
  console.log('Document analysis routes registered');
  
  // Set up Python NLP document analysis routes
  registerPythonNlpRoutes(app);
  console.log('Python NLP document analysis routes registered');
  
  // Set up standard document routes
  registerStandardDocumentRoutes(app);
  console.log('Standard document routes registered');
  
  // Set up document content extraction routes
  registerDocumentContentRoutes(app, storage);
  console.log('Document content routes registered');
  
  // Set up standards comparison routes
  registerStandardsComparisonRoutes(app);
  console.log('Standards comparison routes registered');
  
  // Chemical bottles functionality now integrated into chemicals page

  // API Routes
  // User Management
  app.get("/api/users", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const users = await storage.listUsers();
      const format = req.query.format;

      if (format === 'csv') {
        const reason = req.query.reason as string;
        if (!reason) {
          return res.status(400).json({ message: "Audit reason is required for export" });
        }

        // Log export activity
        await storage.createActivityLog({
          userId: req.user!.id,
          action: 'export',
          entityType: 'users',
          details: { reason, format: 'csv' }
        });

        // Generate CSV
        const csv = ['ID,Username,Email,Full Name,Role,Team,Position,Created At'];
        users.forEach(user => {
          csv.push(`${user.id},"${user.username}","${user.email}","${user.fullName}","${user.role}","${user.team || ''}","${user.position || ''}","${user.createdAt}"`);
        });

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=users.csv');
        return res.send(csv.join('\n'));
      }

      // Regular JSON response
      const sanitizedUsers = users.map(({ password, ...user }) => user);
      res.json(sanitizedUsers);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve users" });
    }
  });

  // Add import endpoint
  app.post("/api/users/import", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const { csvData, reason } = req.body;
      
      if (!reason) {
        return res.status(400).json({ message: "Audit reason is required" });
      }

      if (!csvData) {
        return res.status(400).json({ message: "CSV data is required" });
      }

      const lines = csvData.split('\n');
      const results = {
        total: lines.length - 1,
        imported: 0,
        errors: [] as any[]
      };

      // Skip header
      for (let i = 1; i < lines.length; i++) {
        try {
          const [_, username, email, fullName, role, team, position] = lines[i].split(',');
          const userData = {
            username: username.replace(/"/g, ''),
            email: email.replace(/"/g, ''),
            fullName: fullName.replace(/"/g, ''),
            password: 'ChangeMe123!', // Temporary password
            role: role.replace(/"/g, ''),
            team: team.replace(/"/g, ''),
            position: position.replace(/"/g, '')
          };

          await storage.createUser(userData);
          results.imported++;
        } catch (err) {
          results.errors.push({ line: i, error: err instanceof Error ? err.message : String(err) });
        }
      }

      // Log import activity
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'import',
        entityType: 'users',
        details: { reason, results }
      });

      res.json(results);
    } catch (error) {
      res.status(500).json({ message: "Failed to import users" });
    }
  });

  app.get("/api/users/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const user = await storage.getUser(Number(req.params.id));
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Don't send password hash
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve user" });
    }
  });

  app.post("/api/users", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    // Check if the user has admin or manager role
    const userRole = req.user?.role?.toLowerCase();
    if (userRole !== 'admin' && userRole !== 'manager') {
      return res.status(403).json({ message: "Only administrators and managers can create users" });
    }
    
    try {
      const { auditReason, ...userData } = req.body;
      
      if (!auditReason) {
        return res.status(400).json({ message: "Audit reason is required" });
      }

      const validatedData = insertUserSchema.parse(userData);
      const existingUser = await storage.getUserByUsername(validatedData.username);
      
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }
      
      // Hash the password before storing
      const hashedPassword = await bcrypt.hash(validatedData.password, 10);
      
      const user = await storage.createUser({
        ...validatedData,
        password: hashedPassword
      });

      // Log user creation
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'create',
        entityType: 'user',
        details: {
          reason: auditReason,
          newUserId: user.id,
          username: user.username,
          role: user.role,
          team: user.team,
          position: user.position
        }
      });
      
      // Remove duplicate activity log - already logged above
      
      // Don't send password hash in response
      const { password, ...userWithoutPassword } = user;
      res.status(201).json(userWithoutPassword);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid user data", errors: error.errors });
      }
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  app.put("/api/users/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    // Check if the user has admin or manager role
    const userRole = req.user?.role?.toLowerCase();
    if (userRole !== 'admin' && userRole !== 'manager') {
      return res.status(403).json({ message: "Only administrators and managers can update users" });
    }
    
    try {
      const userId = Number(req.params.id);
      const updates = req.body;
      
      // Remove password from updates if empty
      if (updates.password === "") {
        delete updates.password;
      }
      
      const updatedUser = await storage.updateUser(userId, updates);
      
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Don't send password hash in response
      const { password, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  app.get("/api/users/:id/activity", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const userId = Number(req.params.id);
      const limit = req.query.limit ? Number(req.query.limit) : 10;
      
      const logs = await storage.getActivityLogs(userId, limit);
      res.json(logs);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve activity logs" });
    }
  });
  
  // PATCH endpoint for users to update their own profile
  app.patch("/api/users/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const userId = Number(req.params.id);
      
      // Users can only update their own profile
      if (req.user.id !== userId) {
        return res.status(403).json({ message: "Forbidden. You can only update your own profile." });
      }
      
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Only allow updates to certain fields
      const allowedFields = ['fullname', 'email', 'username', 'avatarurl'];
      const updateData = Object.keys(req.body)
        .filter(key => allowedFields.includes(key))
        .reduce((obj, key) => {
          obj[key] = req.body[key];
          return obj;
        }, {});
      
      // Update user
      const updatedUser = await storage.updateUser(userId, updateData);
      
      // Create activity log for audit
      await storage.createActivityLog({
        userId: req.user.id,
        action: "UPDATE_PROFILE",
        entityType: "user",
        details: { message: "Updated own profile settings" }
      });
      
      // Return user without password
      const { password, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // POST endpoint for users to change their password
  app.post("/api/users/:id/change-password", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const userId = Number(req.params.id);
      
      // Users can only change their own password
      if (req.user.id !== userId) {
        return res.status(403).json({ message: "Forbidden. You can only change your own password." });
      }
      
      const { currentPassword, newPassword } = req.body;
      
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Current password and new password are required" });
      }
      
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Verify current password
      const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
      
      if (!isPasswordValid) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }
      
      // Hash the new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      
      // Update password
      await storage.updateUser(userId, {
        password: hashedPassword
      });
      
      // Create activity log for audit
      await storage.createActivityLog({
        userId: req.user.id,
        action: "CHANGE_PASSWORD",
        entityType: "user",
        details: { message: "Changed password" }
      });
      
      res.json({ message: "Password updated successfully" });
    } catch (error) {
      console.error("Error changing password:", error);
      res.status(500).json({ message: "Failed to change password" });
    }
  });

  // Product Module
  app.get("/api/products", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const products = await storage.listProducts();
      
      // Nếu người dùng là admin, họ có thể xem tất cả sản phẩm
      // Nếu không, chỉ hiển thị sản phẩm do họ tạo hoặc trong cùng team
      const user = await storage.getUser(req.user!.id);
      let filteredProducts = products;
      
      if (user && user.role !== 'admin' && !user.isadmin) {
        // Lọc sản phẩm chỉ hiển thị của người dùng đó tạo hoặc cùng team
        filteredProducts = products.filter(product => 
          product.createdBy === user.id || 
          (product.team && product.team === user.team)
        );
      }
      
      // For each product, get active ingredients
      const productsWithIngredients = await Promise.all(
        filteredProducts.map(async (product) => {
          const activeIngredients = await storage.getProductActiveIngredients(product.id);
          return {
            ...product,
            activeIngredients
          };
        })
      );
      
      // Đảm bảo rằng charset là UTF-8 để hiển thị đúng tiếng Việt
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.json(productsWithIngredients);
    } catch (error) {
      console.error("Error retrieving products:", error);
      res.status(500).json({ message: "Failed to retrieve products" });
    }
  });

  app.get("/api/products/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const productId = Number(req.params.id);
      const product = await storage.getProduct(productId);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      // Kiểm tra quyền truy cập: Admin có quyền xem tất cả, người dùng khác chỉ xem sản phẩm của họ tạo hoặc cùng team
      const user = await storage.getUser(req.user!.id);
      if (user && user.role !== 'admin' && !user.isadmin) {
        if (product.createdBy !== user.id) {
          // Kiểm tra xem sản phẩm có thuộc team của người dùng không
          if (!product.team || product.team !== user.team) {
            return res.status(403).json({ message: "Bạn không có quyền xem sản phẩm này" });
          }
        }
      }
      
      // Get active ingredients for this product with FULL ingredient details
      const ingredients = await storage.getProductActiveIngredients(productId);
      
      // For each ingredient, fetch the full active ingredient details
      const activeIngredients = await Promise.all(
        ingredients.map(async (pai) => {
          const activeIngredient = await storage.getActiveIngredient(pai.activeIngredientId);
          return {
            ...pai,
            activeIngredient
          };
        })
      );
      
      // Return the product with the active ingredients
      const fullProduct = {
        ...product,
        activeIngredients
      };
      
      // Đảm bảo rằng charset là UTF-8 để hiển thị đúng tiếng Việt
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.json(fullProduct);
    } catch (error) {
      console.error("Error retrieving product:", error);
      res.status(500).json({ message: "Failed to retrieve product" });
    }
  });

  app.post("/api/products", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      // Log request body for debugging
      console.log("POST /api/products - Request body:", JSON.stringify(req.body, null, 2));
      
      // Create product first - adding new fields
      const { activeIngredients, reason, ...productData } = req.body;
      
      // Yêu cầu audit reason cho mọi thao tác CRUD
      if (!reason) {
        console.error("Audit reason missing in request");
        return res.status(400).json({ message: "Audit reason is required" });
      }
      
      console.log("Creating activity log for user ID:", req.user!.id);
      
      try {
        // Log the audit trail
        await storage.createActivityLog({
          userId: req.user!.id,
          action: 'create',
          entityType: 'product',
          details: {
            reason,
            data: productData
          }
        });
      } catch (logError) {
        console.error("Error creating activity log:", logError);
        // Continue even if logging fails
      }
      
      console.log("Preparing data for validation...");
      
      // Set the createdBy field to the current user's ID
      const dataForValidation = {
        ...productData,
        createdBy: req.user!.id
      };
      
      console.log("Data for validation:", dataForValidation);
      
      // Validate the product data
      console.log("InsertProductSchema requirements:", Object.keys(insertProductSchema.shape));
      let validatedData;
      try {
        validatedData = insertProductSchema.parse(dataForValidation);
        console.log("Data validated successfully:", validatedData);
      } catch (validationError) {
        console.error("Validation error:", validationError);
        return res.status(400).json({ message: "Invalid product data", errors: validationError });
      }

      try {
        const product = await storage.createProduct(validatedData);
        console.log("Product created successfully:", product);

        // Add active ingredients if provided
        const ingredientPromises = [];
        if (activeIngredients && Array.isArray(activeIngredients)) {
          console.log('Adding active ingredients to product:', product.id, activeIngredients);
          for (const ingredient of activeIngredients) {
            if (ingredient.activeIngredientId) {
              try {
                const productIngredient = await storage.addProductActiveIngredient({
                  productId: product.id,
                  activeIngredientId: ingredient.activeIngredientId,
                  quantity: ingredient.quantity,
                  unit: ingredient.unit
                });
                console.log('Added ingredient to product:', productIngredient);
              } catch (err) {
                console.error('Error adding ingredient to product:', err);
              }
            }
          }
        }

        // Get full product with active ingredients
        const fullProduct = {
          ...product,
          activeIngredients: await storage.getProductActiveIngredients(product.id)
        };
        
        return res.status(201).json(fullProduct);
      } catch (productError) {
        console.error("Error creating product:", productError);
        return res.status(500).json({ 
          message: "Failed to create product",
          details: productError.message
        });
      }
    } catch (error) {
      console.error('Error in product creation handler:', error);
      return res.status(500).json({ 
        message: "Server error while processing product creation",
        details: error.message || "Unknown error"
      });
    }
  });

app.get("/api/products/:id/active-ingredients", async (req, res) => {
    // Log the authentication status
    console.log("Authentication status:", req.isAuthenticated());
    console.log("Session data:", req.session);
    
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const productId = Number(req.params.id);
      console.log("Fetching active ingredients for product ID:", productId);
      
      const ingredients = await storage.getProductActiveIngredients(productId);
      console.log("Found ingredients:", ingredients);
      
      // For each ingredient, fetch the full active ingredient details
      const fullIngredients = await Promise.all(
        ingredients.map(async (pai) => {
          const activeIngredient = await storage.getActiveIngredient(pai.activeIngredientId);
          console.log("Ingredient detail:", activeIngredient);
          return {
            ...pai,
            activeIngredient
          };
        })
      );
      
      console.log("Returning full ingredients:", fullIngredients);
      res.json(fullIngredients);
    } catch (error) {
      console.error("Error fetching product active ingredients:", error);
      res.status(500).json({ message: "Failed to retrieve active ingredients" });
    }
});

app.get("/api/products/:id/formulations", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const productId = Number(req.params.id);
      const formulations = await storage.getFormulationsByProduct(productId);
      
      // Get ingredients for each formulation
      const fullFormulations = await Promise.all(
        formulations.map(async (form) => ({
          ...form,
          ingredients: await storage.getFormulationIngredients(form.id)
        }))
      );
      
      res.json(fullFormulations);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve formulations" });
    }
});

  app.put("/api/products/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const productId = Number(req.params.id);
      const { activeIngredients, ...updates } = req.body;

      // Trước khi cập nhật, lấy thông tin sản phẩm hiện tại để kiểm tra quyền
      const product = await storage.getProduct(productId);
      if (!product) {
        return res.status(404).json({ message: "Sản phẩm không tìm thấy" });
      }
      
      // Kiểm tra quyền cập nhật: Admin có quyền cập nhật tất cả
      // Người dùng thường chỉ cập nhật được sản phẩm của họ tạo
      const user = await storage.getUser(req.user!.id);
      if (user && user.role !== 'admin' && !user.isadmin) {
        if (product.createdBy !== user.id) {
          // Hoặc người dùng có thể là người quản lý (manager) của team sở hữu sản phẩm
          if (!(user.role === 'manager' && product.team === user.team)) {
            return res.status(403).json({ message: "Bạn không có quyền cập nhật sản phẩm này" });
          }
        }
      }
      
      // Update the product details
      const updatedProduct = await storage.updateProduct(productId, updates);
      
      if (!updatedProduct) {
        return res.status(404).json({ message: "Sản phẩm không tìm thấy" });
      }
      
      // If active ingredients are provided, update them
      if (activeIngredients && Array.isArray(activeIngredients)) {
        // First, get current ingredients to compare
        const currentIngredients = await storage.getProductActiveIngredients(productId);
        
        // Add new ingredients that don't exist
        for (const ingredient of activeIngredients) {
          const exists = currentIngredients.some(
            i => i.activeIngredientId === ingredient.activeIngredientId
          );
          
          if (!exists) {
            await storage.addProductActiveIngredient({
              productId,
              activeIngredientId: ingredient.activeIngredientId,
              quantity: ingredient.quantity,
              unit: ingredient.unit
            });
          } else {
            // Update existing ingredient if needed
            await storage.updateProductActiveIngredient(
              productId,
              ingredient.activeIngredientId,
              {
                quantity: ingredient.quantity,
                unit: ingredient.unit
              }
            );
          }
        }
      }
      
      // Get updated product with active ingredients
      const fullProduct = {
        ...updatedProduct,
        activeIngredients: await storage.getProductActiveIngredients(productId)
      };
      
      res.json(fullProduct);
    } catch (error) {
      console.error('Error updating product:', error);
      res.status(500).json({ message: "Failed to update product" });
    }
  });

  app.delete("/api/products/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const productId = Number(req.params.id);
      // Đọc lý do xóa từ cả query và body để tương thích cả hai cách
      const reason = req.query.reason as string || req.body?.reason;
      
      // Yêu cầu lý do audit cho mọi thao tác CRUD
      if (!reason) {
        return res.status(400).json({ message: "Audit reason is required" });
      }
      
      // Trước khi xóa, lấy thông tin sản phẩm hiện tại để kiểm tra quyền
      const product = await storage.getProduct(productId);
      if (!product) {
        return res.status(404).json({ message: "Sản phẩm không tìm thấy" });
      }
      
      // Kiểm tra quyền xóa: Admin có quyền xóa tất cả
      // Người dùng thường chỉ xóa được sản phẩm của họ tạo
      const user = await storage.getUser(req.user!.id);
      if (user && user.role !== 'admin' && !user.isadmin) {
        if (product.createdBy !== user.id) {
          return res.status(403).json({ message: "Bạn không có quyền xóa sản phẩm này" });
        }
      }
      
      // Log the audit trail
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'delete',
        entityType: 'product',
        details: {
          reason,
          productId
        }
      });
      
      await storage.deleteProduct(productId);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete product" });
    }
  });
  
  // Export products to CSV
  app.get("/api/products-export", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    // Yêu cầu lý do audit cho mọi thao tác xuất nhập dữ liệu
    const reason = req.query.reason as string;
    if (!reason) {
      return res.status(400).json({ message: "Audit reason is required" });
    }
    
    // Log the audit trail
    await storage.createActivityLog({
      userId: req.user!.id,
      action: 'export',
      entityType: 'product',
      details: {
        reason,
        type: "CSV export"
      }
    });
    
    try {
      // Get all products with their active ingredients
      const products = await storage.listProducts();
      const productsWithIngredients = await Promise.all(
        products.map(async (product) => {
          const activeIngredients = await storage.getProductActiveIngredients(product.id);
          return {
            ...product,
            activeIngredients
          };
        })
      );
      
      // Create CSV header
      let csv = "ID,Code,Name,Status,Registration Number,Dosage Form,Category,Description,Created Date\n";
      
      // Add product data
      for (const product of productsWithIngredients) {
        // Format data and handle null values
        const row = [
          product.id,
          product.code,
          product.name,
          product.status,
          product.registrationNumber || '',
          product.dosageForm || '',
          product.categoryId || '',
          (product.description || '').replace(/,/g, ';'),
          new Date(product.createdAt).toISOString().split('T')[0]
        ];
        
        csv += row.join(',') + '\n';
      }
      
      // Set headers for file download
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=products.csv');
      
      res.send(csv);
    } catch (error) {
      console.error('Error exporting products:', error);
      res.status(500).json({ message: "Failed to export products" });
    }
  });
  
  // Import products from CSV
  app.post("/api/products-import", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    if (!req.body.csvData) {
      return res.status(400).json({ message: "CSV data is required" });
    }
    
    // Yêu cầu lý do audit cho mọi thao tác xuất nhập dữ liệu
    const { reason } = req.body;
    if (!reason) {
      return res.status(400).json({ message: "Audit reason is required" });
    }
    
    // Log the audit trail
    await storage.createActivityLog({
      userId: req.user!.id,
      action: 'import',
      entityType: 'product',
      details: {
        reason,
        type: "CSV import"
      }
    });
    
    try {
      const csvData = req.body.csvData;
      const lines = csvData.split('\n');
      
      // Skip header line
      const header = lines[0];
      const importResults = {
        total: lines.length - 1,
        imported: 0,
        errors: []
      };
      
      // Process each line
      for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;
        
        const values = lines[i].split(',');
        
        try {
          // Parse CSV values to product data (adjust indices based on your CSV format)
          const productData = {
            code: values[1].trim(),
            name: values[2].trim(),
            status: values[3].trim(),
            registrationNumber: values[4].trim() || null,
            dosageForm: values[5].trim() || null,
            categoryId: values[6].trim() ? parseInt(values[6].trim()) : null,
            description: values[7].trim() || null,
            createdBy: req.user!.id
          };
          
          // Validate the product data
          const validatedData = insertProductSchema.parse(productData);
          
          // Check if product already exists
          const existingProduct = await storage.getProductByCode(productData.code);
          
          if (existingProduct) {
            // Update existing product
            await storage.updateProduct(existingProduct.id, validatedData);
            importResults.imported++;
          } else {
            // Create new product
            await storage.createProduct(validatedData);
            importResults.imported++;
          }
        } catch (err) {
          importResults.errors.push({
            line: i,
            error: err instanceof Error ? err.message : 'Unknown error'
          });
        }
      }
      
      res.json(importResults);
    } catch (error) {
      console.error('Error importing products:', error);
      res.status(500).json({ message: "Failed to import products" });
    }
  });

  app.get("/api/products/:id/formulations", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const productId = Number(req.params.id);
      const formulations = await storage.getFormulationsByProduct(productId);
      res.json(formulations);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve formulations" });
    }
  });

  // Standards Module
  app.get("/api/standards", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const standards = await storage.listStandards();
      res.json(standards);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve standards" });
    }
  });

  app.get("/api/standards/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const standard = await storage.getStandard(Number(req.params.id));
      if (!standard) {
        return res.status(404).json({ message: "Standard not found" });
      }
      res.json(standard);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve standard" });
    }
  });

  app.post("/api/standards", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const validatedData = insertStandardSchema.parse(req.body);
      const standard = await storage.createStandard(validatedData);
      res.status(201).json(standard);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid standard data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create standard" });
    }
  });

  app.put("/api/standards/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const standardId = Number(req.params.id);
      const updates = req.body;
      
      const updatedStandard = await storage.updateStandard(standardId, updates);
      
      if (!updatedStandard) {
        return res.status(404).json({ message: "Standard not found" });
      }
      
      res.json(updatedStandard);
    } catch (error) {
      res.status(500).json({ message: "Failed to update standard" });
    }
  });

  app.get("/api/standards/:id/test-methods", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const standardId = Number(req.params.id);
      const testMethods = await storage.getTestMethodsByStandard(standardId);
      res.json(testMethods);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve test methods" });
    }
  });

  app.get("/api/products/:id/standards", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const productId = Number(req.params.id);
      const standards = await storage.getStandardsByProduct(productId);
      res.json(standards);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve standards" });
    }
  });
  
  // Formulations
  app.get("/api/formulations", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const formulations = await storage.listFormulations();
      res.json(formulations);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve formulations" });
    }
  });
  
  app.get("/api/formulations/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const formulation = await storage.getFormulation(Number(req.params.id));
      if (!formulation) {
        return res.status(404).json({ message: "Formulation not found" });
      }
      res.json(formulation);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve formulation" });
    }
  });
  
  app.post("/api/formulations", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const validatedData = insertFormulationSchema.parse(req.body);
      const formulation = await storage.createFormulation(validatedData);
      res.status(201).json(formulation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid formulation data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create formulation" });
    }
  });
  
  app.get("/api/formulations/:id/ingredients", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const formulationId = Number(req.params.id);
      const ingredients = await storage.getFormulationIngredients(formulationId);
      res.json(ingredients);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve formulation ingredients" });
    }
  });
  
  app.post("/api/formulations/:id/ingredients", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const formulationId = Number(req.params.id);
      const validatedData = insertFormulationIngredientSchema.parse({
        ...req.body,
        formulationId
      });
      
      const ingredient = await storage.addFormulationIngredient(validatedData);
      res.status(201).json(ingredient);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid ingredient data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to add formulation ingredient" });
    }
  });
  
  // Active Ingredients
  app.get("/api/active-ingredients", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const ingredients = await storage.listActiveIngredients();
      console.log("Retrieved active ingredients:", ingredients);
      res.json(ingredients);
    } catch (error) {
      console.error("Error retrieving active ingredients:", error);
      res.status(500).json({ 
        message: "Failed to retrieve active ingredients",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });
  
  app.post("/api/active-ingredients", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      // Yêu cầu lý do kiểm toán cho mọi thao tác CRUD
      // Hỗ trợ cả reason và auditReason để tương thích với client
      const { reason, auditReason, ...ingredientData } = req.body;
      const auditReasonValue = reason || auditReason;
      
      // Kiểm tra lý do audit
      if (!auditReasonValue) {
        return res.status(400).json({ message: "Audit reason is required" });
      }
      
      // Create activity log
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'create',
        entityType: 'active_ingredient',
        details: {
          reason: auditReasonValue,
          data: ingredientData
        }
      });
      
      // Validate data
      const validatedData = insertActiveIngredientSchema.parse({
        ...ingredientData,
        casNumber: ingredientData.casNumber || null,
        molecularFormula: ingredientData.molecularFormula || null,
        molecularWeight: ingredientData.molecularWeight || null,
        standardId: ingredientData.standardId || null,
        description: ingredientData.description || null,
        type: ingredientData.type || 'chemical',
        latinName: ingredientData.latinName || null,
      });
      
      // Create new active ingredient
      const ingredient = await storage.createActiveIngredient(validatedData);
      
      // Return success
      res.status(201).json(ingredient);
    } catch (error) {
      console.error('Error creating active ingredient:', error);
      
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid active ingredient data", errors: error.errors });
      }
      
      // Check for duplicate code constraint error
      if (error.code === '23505' && error.constraint === 'active_ingredients_code_key') {
        return res.status(400).json({ 
          message: "Failed to create active ingredient",
          error: "Active ingredient code already exists"
        });
      }
      
      res.status(500).json({ 
        message: "Failed to create active ingredient",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });
  
  // API endpoint xóa hoạt chất
  // Endpoint lấy lịch sử hoạt động của một hoạt chất
  app.get("/api/active-ingredients/:id/audit-logs", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const id = Number(req.params.id);
      
      // Kiểm tra xem hoạt chất có tồn tại không
      const ingredient = await storage.getActiveIngredient(id);
      if (!ingredient) {
        return res.status(404).json({ message: "Không tìm thấy hoạt chất" });
      }
      
      // Lấy lịch sử hoạt động
      const auditLogs = await storage.getActivityLogsByEntity('active_ingredient', id);
      console.log("Retrieved audit logs for active ingredient:", id, auditLogs.length);
      
      res.json(auditLogs);
    } catch (error) {
      console.error('Error fetching audit logs:', error);
      res.status(500).json({ 
        message: "Không thể lấy lịch sử hoạt động",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.delete("/api/active-ingredients/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const id = Number(req.params.id);
      const userId = (req.user as any).id;
      const { reason } = req.body;
      
      if (!reason) {
        return res.status(400).json({ message: "Bạn cần nhập lý do xóa hoạt chất này" });
      }
      
      // Lấy thông tin hoạt chất trước khi xóa để lưu vào audit log
      const ingredientToDelete = await storage.getActiveIngredient(id);
      
      if (!ingredientToDelete) {
        return res.status(404).json({ message: "Không tìm thấy hoạt chất" });
      }
      
      // Xóa hoạt chất
      await storage.deleteActiveIngredient(id);
      
      // Tạo audit log
      await storage.createActivityLog({
        userId,
        action: "DELETE",
        entityType: "active_ingredient",
        entityId: id.toString(),
        details: {
          deletedIngredient: ingredientToDelete,
          reason
        }
      });
      
      return res.status(200).json({ success: true, message: "Đã xóa hoạt chất thành công" });
    } catch (error) {
      console.error('Error deleting active ingredient:', error);
      return res.status(500).json({ 
        message: "Không thể xóa hoạt chất", 
        error: error instanceof Error ? error.message : "Unknown error" 
      });
    }
  });

  // API endpoint để cập nhật hoạt chất
  app.put("/api/active-ingredients/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const id = Number(req.params.id);
      const { reason, auditReason, ...updateData } = req.body;
      const auditReasonValue = reason || auditReason;
      
      // Kiểm tra lý do audit
      if (!auditReasonValue) {
        return res.status(400).json({ message: "Audit reason is required" });
      }
      
      // Kiểm tra hoạt chất tồn tại không
      const existingIngredient = await storage.getActiveIngredient(id);
      if (!existingIngredient) {
        return res.status(404).json({ message: "Active ingredient not found" });
      }
      
      // Ghi log hoạt động
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'update',
        entityType: 'active_ingredient',
        entityId: id,
        details: {
          reason: auditReasonValue,
          before: existingIngredient,
          after: updateData
        }
      });
      
      // Đảm bảo latinName được xử lý đúng theo loại hoạt chất
      if (updateData.type === 'chemical') {
        // Nếu là hóa dược, latinName luôn null
        updateData.latinName = null;
      }
      
      // Cập nhật hoạt chất
      const updatedIngredient = await storage.updateActiveIngredient(id, updateData);
      
      // Trả về kết quả thành công
      return res.status(200).json(updatedIngredient);
    } catch (error) {
      console.error('Error updating active ingredient:', error);
      
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid active ingredient data", errors: error.errors });
      }
      
      res.status(500).json({ 
        message: "Failed to update active ingredient",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });
  
  app.delete("/api/products/:productId/active-ingredients/:ingredientId", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const productId = Number(req.params.productId);
      const ingredientId = Number(req.params.ingredientId);
      const userId = (req.user as User).id;
      const auditReason = req.query.reason as string;
      
      if (!auditReason) {
        return res.status(400).json({ message: "Audit reason is required" });
      }
      
      await storage.deleteProductActiveIngredient(productId, ingredientId);
      
      // Tạo audit log
      await storage.createActivityLog({
        userId,
        action: "DELETE",
        entityType: "product_active_ingredient",
        entityId: null, // Không có ID riêng vì đây là bảng liên kết
        details: {
          productId,
          activeIngredientId: ingredientId,
          reason: auditReason
        }
      });
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting active ingredient:", error);
      res.status(500).json({ 
        message: "Failed to delete active ingredient from product",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // POST endpoint for adding active ingredients to a product
app.post("/api/products/:id/active-ingredients", async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
  
  try {
    const productId = Number(req.params.id);
    const { activeIngredientId, quantity, unit } = req.body;
    
    // Validate that the product exists
    const product = await storage.getProduct(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    
    // Add the ingredient
    const productIngredient = await storage.addProductActiveIngredient({
      productId,
      activeIngredientId,
      quantity,
      unit
    });
    
    // Get full active ingredient details
    const activeIngredient = await storage.getActiveIngredient(activeIngredientId);
    
    // Return the full product ingredient with associated active ingredient
    res.status(201).json({
      ...productIngredient,
      activeIngredient
    });
  } catch (error) {
    console.error('Error adding ingredient to product:', error);
    res.status(500).json({ message: "Failed to add ingredient to product" });
  }
});
  
  // Production Batches
  app.get("/api/batches", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const batches = await storage.listProductionBatches();
      res.json(batches);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve production batches" });
    }
  });
  
  app.get("/api/formulations/:id/batches", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const formulationId = Number(req.params.id);
      const batches = await storage.getBatchesByFormulation(formulationId);
      res.json(batches);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve formulation batches" });
    }
  });
  
  app.post("/api/batches", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const validatedData = insertProductionBatchSchema.parse({
        ...req.body,
        createdBy: req.user!.id
      });
      
      const batch = await storage.createProductionBatch(validatedData);
      res.status(201).json(batch);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid batch data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create production batch" });
    }
  });
  
  app.get("/api/batches/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const batch = await storage.getProductionBatch(Number(req.params.id));
      if (!batch) {
        return res.status(404).json({ message: "Production batch not found" });
      }
      res.json(batch);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve production batch" });
    }
  });
  
  app.put("/api/batches/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const batchId = Number(req.params.id);
      const updates = req.body;
      
      const updatedBatch = await storage.updateProductionBatch(batchId, updates);
      
      if (!updatedBatch) {
        return res.status(404).json({ message: "Production batch not found" });
      }
      
      res.json(updatedBatch);
    } catch (error) {
      res.status(500).json({ message: "Failed to update production batch" });
    }
  });

  // Inventory Module
  app.get("/api/inventory", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const inventoryItems = await storage.listInventoryItems();
      res.json(inventoryItems);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve inventory items" });
    }
  });

  app.get("/api/inventory/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const item = await storage.getInventoryItem(Number(req.params.id));
      if (!item) {
        return res.status(404).json({ message: "Inventory item not found" });
      }
      res.json(item);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve inventory item" });
    }
  });

  app.post("/api/inventory", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const validatedData = insertInventoryItemSchema.parse(req.body);
      const item = await storage.createInventoryItem(validatedData);
      res.status(201).json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid inventory item data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create inventory item" });
    }
  });

  // Test Request Module
  app.get("/api/test-requests", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const testRequests = await storage.listTestRequests();
      res.json(testRequests);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve test requests" });
    }
  });

  app.get("/api/test-requests/active", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const activeRequests = await storage.getActiveTestRequests();
      res.json(activeRequests);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve active test requests" });
    }
  });

  app.get("/api/test-requests/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const request = await storage.getTestRequest(Number(req.params.id));
      if (!request) {
        return res.status(404).json({ message: "Test request not found" });
      }
      res.json(request);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve test request" });
    }
  });

  app.post("/api/test-requests", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const validatedData = insertTestRequestSchema.parse(req.body);
      const request = await storage.createTestRequest(validatedData);
      res.status(201).json(request);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid test request data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create test request" });
    }
  });

  app.put("/api/test-requests/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const requestId = Number(req.params.id);
      const updates = req.body;
      
      const updatedRequest = await storage.updateTestRequest(requestId, updates);
      
      if (!updatedRequest) {
        return res.status(404).json({ message: "Test request not found" });
      }
      
      res.json(updatedRequest);
    } catch (error) {
      res.status(500).json({ message: "Failed to update test request" });
    }
  });

  // Test Assignments
  app.get("/api/assignments", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const userId = Number(req.query.userId);
      
      if (userId) {
        const assignments = await storage.getAssignmentsByUser(userId);
        return res.json(assignments);
      }
      
      // Future implementation for all assignments
      res.status(400).json({ message: "Please provide userId parameter" });
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve assignments" });
    }
  });

  app.get("/api/assignments/mine", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const assignments = await storage.getAssignmentsByUser(req.user!.id);
      res.json(assignments);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve your assignments" });
    }
  });

  app.get("/api/assignments/today", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const assignments = await storage.getTodayAssignments(req.user!.id);
      res.json(assignments);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve today's assignments" });
    }
  });

  app.get("/api/assignments/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const assignment = await storage.getTestAssignment(Number(req.params.id));
      if (!assignment) {
        return res.status(404).json({ message: "Assignment not found" });
      }
      res.json(assignment);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve assignment" });
    }
  });

  app.post("/api/assignments", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const validatedData = insertTestAssignmentSchema.parse(req.body);
      const assignment = await storage.createTestAssignment(validatedData);
      res.status(201).json(assignment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid assignment data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create assignment" });
    }
  });

  app.put("/api/assignments/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const assignmentId = Number(req.params.id);
      const updates = req.body;
      
      const updatedAssignment = await storage.updateTestAssignment(assignmentId, updates);
      
      if (!updatedAssignment) {
        return res.status(404).json({ message: "Assignment not found" });
      }
      
      res.json(updatedAssignment);
    } catch (error) {
      res.status(500).json({ message: "Failed to update assignment" });
    }
  });

  // Test Results
  app.get("/api/results", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const assignmentId = Number(req.query.assignmentId);
      
      if (assignmentId) {
        const results = await storage.getResultsByAssignment(assignmentId);
        return res.json(results);
      }
      
      // Future implementation for all results
      res.status(400).json({ message: "Please provide assignmentId parameter" });
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve results" });
    }
  });

  app.post("/api/assignments/:id/results", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const assignmentId = Number(req.params.id);
      
      // First check if assignment exists
      const assignment = await storage.getTestAssignment(assignmentId);
      if (!assignment) {
        return res.status(404).json({ message: "Assignment not found" });
      }
      
      // Then create the result
      const result = {
        ...req.body,
        testAssignmentId: assignmentId,
        completedBy: req.user!.id,
        completedAt: new Date()
      };
      
      const validatedData = insertTestResultSchema.parse(result);
      const newResult = await storage.createTestResult(validatedData);
      
      // Update assignment status
      await storage.updateTestAssignment(assignmentId, { status: "completed" });
      
      res.status(201).json(newResult);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid result data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create test result" });
    }
  });

  // AI Module (placeholder for FastAPI integration)
  app.post("/api/ai/parse-document", (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    // This would be integrated with FastAPI
    res.status(501).json({ message: "AI document parsing not implemented yet" });
  });

  app.post("/api/ai/extract-methods", (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    // This would be integrated with FastAPI
    res.status(501).json({ message: "AI method extraction not implemented yet" });
  });

  // Dashboard data
  app.get("/api/dashboard/analyst", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    // Check if user has the analyst role or is an admin
    const userRole = req.user?.role?.toLowerCase();
    if (userRole !== 'analyst' && userRole !== 'admin') {
      return res.status(403).json({ message: "Access denied: Only analysts or admins can view this dashboard" });
    }
    
    try {
      // Get real data from database
      const userId = req.user!.id;
      const myAssignments = await storage.getAssignmentsByUser(userId);
      
      // Get completed results for today
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const testResults = await storage.getResultsByAssignment(myAssignments.map(a => a.id));
      const completedToday = testResults.filter(result => 
        new Date(result.completedAt || 0) >= today
      ).length;
      
      // Get test requests pending review
      const pendingReview = testResults.filter(result => 
        result.status === 'pending_review'
      ).length;
      
      // Get today's assignments
      const todayAssignments = await storage.getTodayAssignments();
      
      // Calculate pass rate
      const passRate = testResults.length > 0 
        ? Math.round((testResults.filter(r => r.status === 'passed').length / testResults.length) * 100)
        : 0;
      
      // Get activity logs
      const recentActivity = await storage.getActivityLogs(userId, 5);
      
      res.json({
        stats: {
          activeAssignments: myAssignments.filter(a => a.status === 'assigned').length,
          completedToday,
          pendingReview,
          passRate
        },
        recentAssignments: myAssignments.slice(0, 5),
        todayTests: todayAssignments,
        pendingSamples: [], // This would be replaced with actual data when implemented
        recentResults: testResults.slice(0, 3),
        recentActivity
      });
    } catch (error) {
      console.error('Error getting analyst dashboard:', error);
      res.status(500).json({ message: "Failed to retrieve dashboard data" });
    }
  });

  app.get("/api/dashboard/researcher", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    // Check if user has the researcher role or is an admin
    const userRole = req.user?.role?.toLowerCase();
    const userTeam = req.user?.team?.toLowerCase();
    
    // Allow access to research team members or admins
    if (userTeam !== 'research' && userRole !== 'admin') {
      return res.status(403).json({ message: "Access denied: Only research team members or admins can view this dashboard" });
    }
    
    try {
      const userId = req.user!.id;
      
      // Get formulations
      const formulations = await storage.listFormulations();
      
      // Get active ingredients
      const activeIngredients = await storage.listActiveIngredients();
      
      // Get active products
      const products = await storage.listProducts();
      
      // Get activity logs
      const recentActivity = await storage.getActivityLogs(userId, 5);
      
      // Example structure of project data (would be implemented in storage)
      const projectsData = []; // This would come from database
      
      // Example structure of pending tests
      const pendingTests = []; // This would come from database
      
      // Example structure of recent results
      const recentResults = []; // This would come from database
      
      res.json({
        formulations: formulations.map(f => ({
          id: f.id,
          product_name: products.find(p => p.id === f.productId)?.name || 'Unknown Product',
          version: f.version,
          status: f.status,
          modified_date: f.createdAt.toISOString().split('T')[0],
          stability: 'not-started', // This would come from stability data
          tests_complete: false
        })),
        projects: projectsData,
        pendingTests: pendingTests,
        recentResults: recentResults,
        activeIngredients: activeIngredients.map(ai => ({
          id: ai.id,
          name: ai.name,
          category: ai.type,
          total_products: 0, // This would be calculated from product-ingredient relationship
          recent_analysis: 'pending',
          last_updated: ai.updatedAt ? ai.updatedAt.toISOString().split('T')[0] : ai.createdAt.toISOString().split('T')[0]
        })),
        recentActivity
      });
    } catch (error) {
      console.error('Error getting researcher dashboard:', error);
      res.status(500).json({ message: "Failed to retrieve dashboard data" });
    }
  });

  app.get("/api/dashboard/manager", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    // Check if user has the manager role or is an admin
    const userRole = req.user?.role?.toLowerCase();
    if (userRole !== 'manager' && userRole !== 'admin') {
      return res.status(403).json({ message: "Access denied: Only managers or admins can view this dashboard" });
    }
    
    try {
      // Get real data for dashboard
      const activeRequests = await storage.getActiveTestRequests();
      
      // Get inventory items with potential issues
      const inventoryItems = await storage.listInventoryItems();
      const lowStockItems = inventoryItems.filter(item => 
        (item.quantity !== null && item.minQuantity !== null) && 
        (item.quantity < item.minQuantity)
      );
      
      // Get recent activity for all users
      const recentActivity = await storage.getActivityLogs(0, 10); // 0 means all users
      
      // For test results data, query actual results
      const products = await storage.listProducts();
      const formulations = await storage.listFormulations();
      
      res.json({
        stats: {
          activeTestRequests: activeRequests.length,
          pendingResults: activeRequests.filter(r => r.status === 'pending').length,
          lowStockItems: lowStockItems.length,
          products: products.length,
          formulations: formulations.length
        },
        testResultsData: {
          passed: 0, // Would be replaced with actual counts when implemented
          inProgress: 0,
          failed: 0
        },
        activeRequests: activeRequests.slice(0, 4),
        inventoryAlerts: lowStockItems.map(item => ({
          id: item.id,
          name: item.name,
          type: "low_stock",
          value: `Low stock (${item.quantity} ${item.unit} remaining)`
        })),
        recentActivity
      });
    } catch (error) {
      console.error('Error getting manager dashboard:', error);
      res.status(500).json({ message: "Failed to retrieve dashboard data" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
