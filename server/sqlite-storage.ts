import session from 'express-session';
import * as ConnectSqlite from 'connect-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { db, sqlite } from './db-sqlite';
import { eq, desc, and } from 'drizzle-orm';
import bcrypt from 'bcrypt';
import { IStorage } from './storage';
import type {
  User, InsertUser, ActivityLog, InsertActivityLog, Product, Formulation,
  FormulationIngredient, ActiveIngredient, InsertActiveIngredient,
  ProductActiveIngredient, InsertProductActiveIngredient, PharmaceuticalMaterial,
  InsertPharmaceuticalMaterial
} from '../shared/schema';

// Get directory path
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Configure session store
const SQLiteStore = ConnectSqlite.default(session);

export class SQLiteStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new SQLiteStore({
      db: 'session-store.sqlite',
      dir: join(__dirname, '..', 'data'),
      concurrentDB: true
    });
  }
  
  // Get direct access to the database for raw queries
  async getDB() {
    return sqlite;
  }

  // User management
  async getUser(id: number): Promise<User | undefined> {
    return sqlite.prepare(
      'SELECT * FROM users WHERE id = ?'
    ).get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return sqlite.prepare(
      'SELECT * FROM users WHERE username = ?'
    ).get(username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(insertUser.password, 10);
    
    const result = sqlite.prepare(`
      INSERT INTO users (username, email, "fullName", role, team, position, password, "isActive")
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      RETURNING *
    `).get(
      insertUser.username,
      insertUser.email,
      insertUser.fullName,
      insertUser.role,
      insertUser.team,
      insertUser.position,
      hashedPassword,
      insertUser.isActive ? 1 : 0
    );
    
    return result;
  }

  async updateUser(id: number, updates: Partial<User>): Promise<User | undefined> {
    // First get the existing user
    const existingUser = await this.getUser(id);
    if (!existingUser) return undefined;

    // Prepare update fields and values
    const updateFields: string[] = [];
    const updateValues: any[] = [];

    // Manually handle each field to ensure proper typing and safety
    if (updates.username !== undefined) {
      updateFields.push('username = ?');
      updateValues.push(updates.username);
    }
    
    if (updates.email !== undefined) {
      updateFields.push('email = ?');
      updateValues.push(updates.email);
    }
    
    if (updates.fullName !== undefined) {
      updateFields.push('"fullName" = ?');
      updateValues.push(updates.fullName);
    }
    
    if (updates.role !== undefined) {
      updateFields.push('role = ?');
      updateValues.push(updates.role);
    }
    
    if (updates.team !== undefined) {
      updateFields.push('team = ?');
      updateValues.push(updates.team);
    }
    
    if (updates.position !== undefined) {
      updateFields.push('position = ?');
      updateValues.push(updates.position);
    }
    
    if (updates.avatarUrl !== undefined) {
      updateFields.push('"avatarUrl" = ?');
      updateValues.push(updates.avatarUrl);
    }
    
    if (updates.isActive !== undefined) {
      updateFields.push('"isActive" = ?');
      updateValues.push(updates.isActive ? 1 : 0);
    }
    
    if (updates.password !== undefined) {
      updateFields.push('password = ?');
      const hashedPassword = await bcrypt.hash(updates.password, 10);
      updateValues.push(hashedPassword);
    }
    
    if (updates.lastLogin !== undefined) {
      updateFields.push('"lastLogin" = ?');
      updateValues.push(updates.lastLogin);
    }

    // If no updates, return existing user
    if (updateFields.length === 0) {
      return existingUser;
    }

    // Add id to values for WHERE clause
    updateValues.push(id);

    // Execute update
    const query = `
      UPDATE users 
      SET ${updateFields.join(', ')}
      WHERE id = ?
      RETURNING *
    `;
    
    return sqlite.prepare(query).get(...updateValues);
  }

  async listUsers(): Promise<User[]> {
    return sqlite.prepare('SELECT * FROM users').all();
  }

  async getUsersByTeam(team: string): Promise<User[]> {
    return sqlite.prepare('SELECT * FROM users WHERE team = ?').all(team);
  }

  async getUsersByPosition(position: string): Promise<User[]> {
    return sqlite.prepare('SELECT * FROM users WHERE position = ?').all(position);
  }

  async getUsersByRole(role: string): Promise<User[]> {
    return sqlite.prepare('SELECT * FROM users WHERE role = ?').all(role);
  }

  // Activity logs
  async createActivityLog(log: InsertActivityLog): Promise<ActivityLog> {
    try {
      // Kiểm tra và đảm bảo bảng activity_logs tồn tại
      const tableCheck = sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='activity_logs'").get();
      if (!tableCheck) {
        console.error("Table activity_logs does not exist");
        sqlite.exec(`
          CREATE TABLE IF NOT EXISTS activity_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            userId INTEGER NOT NULL,
            action TEXT NOT NULL,
            entity_type TEXT NOT NULL,
            details TEXT,
            "createdAt" TEXT DEFAULT CURRENT_TIMESTAMP
          );
        `);
        console.log("Created activity_logs table");
      }
      
      // Chuyển đổi details thành JSON string nếu nó là một object
      const detailsStr = typeof log.details === 'object' ? JSON.stringify(log.details) : log.details;
      
      console.log("Creating activity log:", {
        userId: log.userId,
        action: log.action,
        entityType: log.entityType,
        details: detailsStr ? detailsStr.substring(0, 50) + "..." : null
      });
      
      const result = sqlite.prepare(`
        INSERT INTO activity_logs (userId, action, entity_type, details)
        VALUES (?, ?, ?, ?)
      `).run(log.userId, log.action, log.entityType, detailsStr);
      
      // Trả về ID được tạo, hoặc phát hiện lỗi
      if (!result.lastInsertRowid) {
        throw new Error("No lastInsertRowid returned");
      }
      
      // Tìm bản ghi vừa được chèn
      return {
        id: Number(result.lastInsertRowid), 
        userId: log.userId,
        action: log.action,
        entityType: log.entityType,
        details: log.details,
        createdAt: new Date()
      } as ActivityLog;
    } catch (error) {
      console.error("Error creating activity log:", error);
      // Trả về một đối tượng giả mà không gây lỗi
      return {
        id: 0,
        userId: log.userId,
        action: log.action,
        entityType: log.entityType,
        details: log.details,
        createdAt: new Date()
      } as ActivityLog;
    }
  }

  async getActivityLogs(userId: number, limit: number = 10): Promise<ActivityLog[]> {
    const rows = sqlite.prepare(`
      SELECT * FROM activity_logs 
      WHERE userId = ? 
      ORDER BY createdAt DESC 
      LIMIT ?
    `).all(userId, limit) as any[];
    
    return rows.map(row => ({
      id: row.id,
      createdAt: new Date(row.created_at || row.createdAt),
      details: row.details ? JSON.parse(row.details) : null,
      action: row.action,
      userId: row.user_id || row.userId,
      entityType: row.entity_type || row.entityType
    }));
  }
  
  /**
   * Lấy lịch sử hoạt động dựa trên loại đối tượng và ID đối tượng
   * @param entityType Loại đối tượng (ví dụ: 'active_ingredient', 'product', etc.)
   * @param entityId ID của đối tượng cần lấy lịch sử
   * @param limit Số lượng bản ghi tối đa cần lấy
   * @returns Danh sách các bản ghi lịch sử
   */
  async getActivityLogsByEntity(entityType: string, entityId: number, limit: number = 20): Promise<ActivityLog[]> {
    const db = await this.getDB();
    
    try {
      // Lấy dữ liệu từ bảng lịch sử hoạt động có chứa entityType và entityId trong details
      const stmt = db.prepare(`
        SELECT al.*, u.username 
        FROM activity_logs al
        LEFT JOIN users u ON al.userId = u.id
        WHERE al.entity_type = ? AND 
              (
                al.details LIKE ? OR 
                al.details LIKE ? OR
                al.details LIKE ? OR
                al.details LIKE ?
              )
        ORDER BY al.createdAt DESC 
        LIMIT ?
      `);
      
      // Tìm kiếm các patterns khác nhau trong chuỗi JSON để bắt tất cả trường hợp
      const idStr = entityId.toString();
      const rows = stmt.all(
        entityType, 
        `%"id":${idStr},%`,         // {"id":123,...}
        `%"id": ${idStr},%`,        // {"id": 123,...}
        `%"entityId":${idStr},%`,   // {"entityId":123,...}
        `%"entityId": ${idStr},%`,  // {"entityId": 123,...}
        limit
      ) as any[];
      
      const logs = rows.map(row => ({
        id: row.id,
        createdAt: new Date(row.createdAt),
        details: row.details ? JSON.parse(row.details) : null,
        action: row.action,
        userId: row.userId,
        username: row.username,
        entityType: row.entity_type || row.entityType
      }));
      
      return logs;
    } catch (error) {
      console.error("Error getting activity logs by entity:", error);
      return [];
    }
  }

  // Product management
  async getProduct(id: number): Promise<Product | undefined> {
    return sqlite.prepare('SELECT * FROM products WHERE id = ?').get(id);
  }

  async getProductByCode(code: string): Promise<Product | undefined> {
    return sqlite.prepare('SELECT * FROM products WHERE code = ?').get(code);
  }

  async createProduct(productData: any): Promise<any> {
    try {
      console.log("Creating product with data:", JSON.stringify(productData, null, 2));
      
      // Đảm bảo cấu trúc cột phù hợp với bảng thực tế
      const result = sqlite.prepare(`
        INSERT INTO products (
          name, code, description, sequence, registrationNumber,
          dosageForm, categoryId, status, createdBy, researcherId,
          qualityManagerId, attributes
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        productData.name,
        productData.code,
        productData.description || null,
        productData.sequence || null,
        productData.registrationNumber || null,
        productData.dosageForm || null,
        productData.categoryId || null,
        productData.status || 'draft',
        productData.createdBy,
        productData.researcherId || null,
        productData.qualityManagerId || null,
        productData.attributes ? JSON.stringify(productData.attributes) : null
      );
      
      if (!result.lastInsertRowid) {
        throw new Error("Failed to create product: No ID returned");
      }
      
      // Lấy sản phẩm vừa tạo
      return this.getProduct(Number(result.lastInsertRowid));
    } catch (error) {
      console.error("Error creating product in SQLite:", error);
      throw error;
    }
  }

  async updateProduct(id: number, updates: any): Promise<any> {
    try {
      console.log("Updating product with ID:", id, "Updates:", JSON.stringify(updates, null, 2));
      
      // Get existing product
      const existingProduct = await this.getProduct(id);
      if (!existingProduct) {
        console.error("Product not found:", id);
        return undefined;
      }

      // Prepare update fields and values
      const updateFields: string[] = [];
      const updateValues: any[] = [];

      // Handle each possible field based on actual database schema
      const fields = [
        'name', 'code', 'description', 'sequence', 'registrationNumber',
        'dosageForm', 'categoryId', 'status', 'attributes',
        'researcherId', 'qualityManagerId'
      ];

      fields.forEach(field => {
        if (updates[field] !== undefined) {
          updateFields.push(`${field} = ?`);
          // Handle JSON fields
          if (field === 'attributes' && typeof updates[field] === 'object') {
            updateValues.push(JSON.stringify(updates[field]));
          } else {
            updateValues.push(updates[field]);
          }
        }
      });

      // If no updates, return existing product
      if (updateFields.length === 0) {
        console.log("No fields to update");
        return existingProduct;
      }

      // Add id to values for WHERE clause
      updateValues.push(id);

      // Execute update
      const query = `
        UPDATE products 
        SET ${updateFields.join(', ')}
        WHERE id = ?
      `;
      
      console.log("Running update query, fields:", updateFields);
      const result = sqlite.prepare(query).run(...updateValues);
      
      if (result.changes === 0) {
        console.warn("No rows were updated");
      }
      
      // Return updated product
      return this.getProduct(id);
    } catch (error) {
      console.error("Error updating product:", error);
      throw error;
    }
  }

  async listProducts(): Promise<any[]> {
    return sqlite.prepare('SELECT * FROM products').all();
  }

  // Formulation management
  async getFormulation(id: number): Promise<Formulation | undefined> {
    return sqlite.prepare('SELECT * FROM formulations WHERE id = ?').get(id);
  }

  async getFormulationsByProduct(productId: number): Promise<Formulation[]> {
    return sqlite.prepare('SELECT * FROM formulations WHERE productId = ?').all(productId);
  }

  async createFormulation(formulationData: any): Promise<any> {
    const result = sqlite.prepare(`
      INSERT INTO formulations (
        productId, version, name, code, description, status, 
        effectiveDate, expiryDate, createdBy, createdAt
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      RETURNING *
    `).get(
      formulationData.productId,
      formulationData.version,
      formulationData.name,
      formulationData.code,
      formulationData.description,
      formulationData.status,
      formulationData.effectiveDate,
      formulationData.expiryDate,
      formulationData.createdBy
    );
    
    return result;
  }

  async listFormulations(): Promise<any[]> {
    return sqlite.prepare('SELECT * FROM formulations').all();
  }
  
  async updateFormulation(id: number, updates: Partial<Formulation>): Promise<Formulation | undefined> {
    try {
      // Check if formulation exists
      const existingFormulation = await this.getFormulation(id);
      if (!existingFormulation) return undefined;

      // Prepare update fields and values
      const updateFields: string[] = [];
      const updateValues: any[] = [];

      // Add each field that should be updated
      if (updates.productId !== undefined) {
        updateFields.push('productId = ?');
        updateValues.push(updates.productId);
      }
      if (updates.version !== undefined) {
        updateFields.push('version = ?');
        updateValues.push(updates.version);
      }
      if (updates.name !== undefined) {
        updateFields.push('name = ?');
        updateValues.push(updates.name);
      }
      if (updates.code !== undefined) {
        updateFields.push('code = ?');
        updateValues.push(updates.code);
      }
      if (updates.status !== undefined) {
        updateFields.push('status = ?');
        updateValues.push(updates.status);
      }
      if (updates.description !== undefined) {
        updateFields.push('description = ?');
        updateValues.push(updates.description);
      }
      if (updates.effectiveDate !== undefined) {
        updateFields.push('effectiveDate = ?');
        updateValues.push(updates.effectiveDate);
      }
      if (updates.expiryDate !== undefined) {
        updateFields.push('expiryDate = ?');
        updateValues.push(updates.expiryDate);
      }

      // If nothing to update, return the original
      if (updateFields.length === 0) return existingFormulation;

      // Add id to values for WHERE clause
      updateValues.push(id);

      // Execute update
      const query = `
        UPDATE formulations 
        SET ${updateFields.join(', ')} 
        WHERE id = ?
      `;
      
      console.log("Executing update query:", query, updateValues);
      sqlite.prepare(query).run(...updateValues);
      
      // Return updated formulation
      return this.getFormulation(id);
    } catch (error) {
      console.error("Error updating formulation:", error);
      throw error;
    }
  }

  async deleteFormulationIngredients(formulationId: number): Promise<void> {
    try {
      const query = 'DELETE FROM formulation_ingredients WHERE formulationId = ?';
      console.log(`Deleting all ingredients for formulation ${formulationId}`);
      sqlite.prepare(query).run(formulationId);
    } catch (error) {
      console.error("Error deleting formulation ingredients:", error);
      throw error;
    }
  }

  async deleteFormulation(id: number): Promise<void> {
    try {
      // Start a transaction
      const transaction = sqlite.transaction(() => {
        // First delete the ingredients
        sqlite.prepare('DELETE FROM formulation_ingredients WHERE formulationId = ?').run(id);
        
        // Then delete the formulation
        sqlite.prepare('DELETE FROM formulations WHERE id = ?').run(id);
      });
      
      // Execute the transaction
      transaction();
    } catch (error) {
      console.error("Error deleting formulation:", error);
      throw error;
    }
  }

  async getFormulationIngredients(formulationId: number): Promise<FormulationIngredient[]> {
    return sqlite.prepare(`
      SELECT * FROM formulation_ingredients 
      WHERE formulationId = ?
    `).all(formulationId);
  }

  async addFormulationIngredient(ingredientData: any): Promise<FormulationIngredient> {
    // Check if formulation_ingredients table has required columns
    const tableInfo = sqlite.prepare("PRAGMA table_info(formulation_ingredients)").all();
    const columns = tableInfo.map(col => col.name.toLowerCase());
    
    console.log("Received ingredient data:", JSON.stringify(ingredientData));
    
    // Map amountAdded to actualQuantity if it exists
    if (ingredientData.amountAdded !== undefined) {
      ingredientData.actualQuantity = ingredientData.amountAdded;
      console.log(`Mapped amountAdded (${ingredientData.amountAdded}) to actualQuantity`);
    }
    
    // Build dynamic SQL based on available columns
    const columnNames = ['formulationId', 'type', 'itemId', 'quantity', 'unit'];
    const values = [
      ingredientData.formulationId,
      ingredientData.type,
      ingredientData.itemId,
      ingredientData.quantity,
      ingredientData.unit
    ];
    
    // Add optional columns if they exist
    const optionalFields = [
      {name: 'actualQuantity', value: ingredientData.actualQuantity},
      {name: 'function', value: ingredientData.function},
      {name: 'itemName', value: ingredientData.itemName},
      {name: 'manufacturer', value: ingredientData.manufacturer},
      {name: 'batchNumber', value: ingredientData.batchNumber},
      {name: 'standard', value: ingredientData.standard}
    ];
    
    for (const field of optionalFields) {
      if (columns.includes(field.name.toLowerCase()) && field.value !== undefined) {
        columnNames.push(field.name);
        values.push(field.value);
      }
    }
    
    // Create placeholders for SQL
    const placeholders = values.map(() => '?').join(', ');
    
    const query = `
      INSERT INTO formulation_ingredients (
        ${columnNames.join(', ')}
      )
      VALUES (${placeholders})
      RETURNING *
    `;
    
    const result = sqlite.prepare(query).get(...values);
    return result;
  }

  // Active ingredients management
  async getActiveIngredient(id: number): Promise<ActiveIngredient | undefined> {
    return sqlite.prepare('SELECT * FROM active_ingredients WHERE id = ?').get(id);
  }

  async listActiveIngredients(): Promise<ActiveIngredient[]> {
    return sqlite.prepare('SELECT * FROM active_ingredients').all();
  }

  async createActiveIngredient(ingredient: InsertActiveIngredient): Promise<ActiveIngredient> {
    try {
      // Check if table has the required columns
      const tableInfo = sqlite.prepare("PRAGMA table_info(active_ingredients)").all();
      const columns = tableInfo.map(col => col.name.toLowerCase());
      
      // Build our column list and values array
      const insertableColumns = ['name', 'manufacturer', 'testingStandard', 'code'];
      const insertableValues = [
        ingredient.name,
        ingredient.manufacturer,
        ingredient.testingStandard,
        ingredient.code
      ];
      
      // Add new fields if they exist in the table
      const optionalFields = [
        {name: 'casnumber', value: ingredient.casNumber},
        {name: 'molecularformula', value: ingredient.molecularFormula},
        {name: 'molecularweight', value: ingredient.molecularWeight},
        {name: 'standardid', value: ingredient.standardId},
        {name: 'description', value: ingredient.description},
        {name: 'type', value: ingredient.type},
        {name: 'latin_name', value: ingredient.latinName}
      ];
      
      for (const field of optionalFields) {
        if (columns.includes(field.name.toLowerCase()) && field.value !== undefined) {
          insertableColumns.push(field.name);
          insertableValues.push(field.value);
        }
      }
      
      // Check if properties column exists 
      if (columns.includes('properties') && ingredient.properties !== undefined) {
        insertableColumns.push('properties');
        insertableValues.push(JSON.stringify(ingredient.properties));
      }
      
      // Create placeholders for SQL query
      const placeholders = insertableValues.map(() => '?').join(', ');
      
      const query = `
        INSERT INTO active_ingredients (
          ${insertableColumns.join(', ')}
        )
        VALUES (${placeholders})
        RETURNING *
      `;
      
      console.log("Executing SQL:", query);
      console.log("With values:", insertableValues);
      
      const result = sqlite.prepare(query).get(...insertableValues);
      
      console.log("Created active ingredient:", result);
      return result;
    } catch (error) {
      console.error("Error creating active ingredient in SQLite:", error);
      throw error;
    }
  }

  async deleteActiveIngredient(id: number): Promise<void> {
    try {
      // Check if active ingredient exists before deleting
      const existingIngredient = await this.getActiveIngredient(id);
      if (!existingIngredient) {
        throw new Error("Active ingredient not found");
      }
      
      // Execute delete statement
      const stmt = sqlite.prepare("DELETE FROM active_ingredients WHERE id = ?");
      stmt.run(id);
      console.log(`Deleted active ingredient with ID: ${id}`);
    } catch (error) {
      console.error("Error deleting active ingredient:", error);
      throw error;
    }
  }
  
  async updateActiveIngredient(id: number, updates: Partial<ActiveIngredient>): Promise<ActiveIngredient | undefined> {
    try {
      // Check if active ingredient exists
      const existingIngredient = this.getActiveIngredient(id);
      if (!existingIngredient) return undefined;

      // Check if table has the required columns
      const tableInfo = sqlite.prepare("PRAGMA table_info(active_ingredients)").all();
      const columns = tableInfo.map(col => col.name.toLowerCase());
      
      // Prepare update fields and values
      const updateFields: string[] = [];
      const updateValues: any[] = [];

      // Handle standard fields
      if (updates.name !== undefined) {
        updateFields.push('name = ?');
        updateValues.push(updates.name);
      }

      if (updates.manufacturer !== undefined) {
        updateFields.push('manufacturer = ?');
        updateValues.push(updates.manufacturer);
      }

      if (updates.testingStandard !== undefined) {
        updateFields.push('testingStandard = ?');
        updateValues.push(updates.testingStandard);
      }

      if (updates.code !== undefined) {
        updateFields.push('code = ?');
        updateValues.push(updates.code);
      }
      
      // Optional fields
      const optionalFields = [
        {column: 'casnumber', value: updates.casNumber},
        {column: 'molecularformula', value: updates.molecularFormula},
        {column: 'molecularweight', value: updates.molecularWeight},
        {column: 'standardid', value: updates.standardId},
        {column: 'description', value: updates.description},
        {column: 'type', value: updates.type},
        {column: 'latin_name', value: updates.latinName}
      ];
      
      for (const field of optionalFields) {
        if (columns.includes(field.column.toLowerCase()) && field.value !== undefined) {
          updateFields.push(`${field.column} = ?`);
          updateValues.push(field.value);
        }
      }
      
      // Handle properties if it exists
      if (columns.includes('properties') && updates.properties !== undefined) {
        updateFields.push('properties = ?');
        updateValues.push(JSON.stringify(updates.properties));
      }
      
      // If no updates, return existing ingredient
      if (updateFields.length === 0) {
        return existingIngredient as ActiveIngredient;
      }
      
      // Add id to values for WHERE clause
      updateValues.push(id);
      
      // Execute update
      const query = `
        UPDATE active_ingredients 
        SET ${updateFields.join(', ')}
        WHERE id = ?
        RETURNING *
      `;
      
      console.log("Executing update SQL:", query);
      console.log("With values:", updateValues);
      
      const result = sqlite.prepare(query).get(...updateValues);
      
      console.log("Updated active ingredient:", result);
      return result;
    } catch (error) {
      console.error("Error updating active ingredient in SQLite:", error);
      throw error;
    }
  }

  // Product-active ingredient relationships
  async getProductActiveIngredients(productId: number): Promise<ProductActiveIngredient[]> {
    return sqlite.prepare(`
      SELECT * FROM product_active_ingredients 
      WHERE productId = ?
    `).all(productId);
  }

  async addProductActiveIngredient(ingredient: InsertProductActiveIngredient): Promise<ProductActiveIngredient> {
    const result = sqlite.prepare(`
      INSERT INTO product_active_ingredients (
        productId, activeIngredientId, 
        quantity, unit
      )
      VALUES (?, ?, ?, ?)
      RETURNING *
    `).get(
      ingredient.productId,
      ingredient.activeIngredientId,
      ingredient.quantity,
      ingredient.unit
    );
    
    return result;
  }

  async updateProductActiveIngredient(
    productId: number, 
    activeIngredientId: number, 
    updates: Partial<ProductActiveIngredient>
  ): Promise<ProductActiveIngredient | undefined> {
    // Check if relationship exists
    const existingRelation = sqlite.prepare(`
      SELECT * FROM product_active_ingredients 
      WHERE productId = ? AND activeIngredientId = ?
    `).get(productId, activeIngredientId);
    
    if (!existingRelation) return undefined;

    // Prepare update fields and values
    const updateFields: string[] = [];
    const updateValues: any[] = [];

    if (updates.quantity !== undefined) {
      updateFields.push('quantity = ?');
      updateValues.push(updates.quantity);
    }
    
    if (updates.unit !== undefined) {
      updateFields.push('unit = ?');
      updateValues.push(updates.unit);
    }

    // If no updates, return existing relation
    if (updateFields.length === 0) {
      return existingRelation;
    }

    // Add ids to values for WHERE clause
    updateValues.push(productId);
    updateValues.push(activeIngredientId);

    // Execute update
    const query = `
      UPDATE product_active_ingredients 
      SET ${updateFields.join(', ')}
      WHERE productId = ? AND activeIngredientId = ?
      RETURNING *
    `;
    
    return sqlite.prepare(query).get(...updateValues);
  }

  async deleteProductActiveIngredient(productId: number, activeIngredientId: number): Promise<void> {
    sqlite.prepare(`
      DELETE FROM product_active_ingredients 
      WHERE productId = ? AND activeIngredientId = ?
    `).run(productId, activeIngredientId);
  }

  // Stub methods for other functionality
  async deleteProduct(id: number) {
    // Xóa product active ingredients trước 
    sqlite.prepare('DELETE FROM product_active_ingredients WHERE productId = ?').run(id);
    
    // Sau đó xóa sản phẩm
    sqlite.prepare('DELETE FROM products WHERE id = ?').run(id);
    return;
  }
  async getProductionBatch(id: number) {
    try {
      const stmt = sqlite.prepare(
        "SELECT * FROM production_batches WHERE id = ?"
      );
      const result = stmt.get(id);
      return result;
    } catch (error) {
      console.error("Error getting production batch:", error);
      return undefined;
    }
  }

  async getBatchesByFormulation(formulationId: number) {
    try {
      const stmt = sqlite.prepare(
        "SELECT pb.*, u.username as createdByUsername " + 
        "FROM production_batches pb " +
        "LEFT JOIN users u ON pb.created_by = u.id " +
        "WHERE pb.formulation_id = ? " +
        "ORDER BY pb.created_at DESC"
      );
      const result = stmt.all(formulationId);
      return result;
    } catch (error) {
      console.error("Error getting batches by formulation:", error);
      return [];
    }
  }

  // Helper function to convert camelCase to snake_case
  toSnakeCase(key: string): string {
    return key.replace(/([A-Z])/g, "_$1").toLowerCase();
  }

  async createProductionBatch(batchData: any) {
    try {
      // Convert camelCase to snake_case for all keys
      const snakeCaseData: Record<string, any> = {};
      Object.keys(batchData).forEach(key => {
        snakeCaseData[this.toSnakeCase(key)] = batchData[key];
      });

      // Build columns and placeholders
      const columns = Object.keys(snakeCaseData).join(", ");
      const placeholders = Object.keys(snakeCaseData).map(() => "?").join(", ");
      const values = Object.values(snakeCaseData);

      // Prepare and execute the query
      const stmt = sqlite.prepare(
        `INSERT INTO production_batches (${columns}) VALUES (${placeholders})`
      );
      
      const result = stmt.run(...values);
      const id = result.lastInsertRowid;
      
      return { id, ...batchData };
    } catch (error) {
      console.error("Error creating production batch:", error);
      throw error;
    }
  }

  async updateProductionBatch(id: number, updates: any) {
    try {
      if (Object.keys(updates).length === 0) {
        const existingBatch = await this.getProductionBatch(id);
        return existingBatch;
      }

      // Convert camelCase to snake_case for all updates
      const snakeCaseUpdates: Record<string, any> = {};
      Object.keys(updates).forEach(key => {
        snakeCaseUpdates[this.toSnakeCase(key)] = updates[key];
      });

      // Build the SET clause
      const setClause = Object.keys(snakeCaseUpdates)
        .map(key => `${key} = ?`)
        .join(", ");
      
      const values = [...Object.values(snakeCaseUpdates), id];

      // Prepare and execute the statement
      const stmt = sqlite.prepare(
        `UPDATE production_batches SET ${setClause} WHERE id = ?`
      );
      
      stmt.run(...values);

      return this.getProductionBatch(id);
    } catch (error) {
      console.error("Error updating production batch:", error);
      throw error;
    }
  }

  async listProductionBatches() {
    try {
      const stmt = sqlite.prepare(
        "SELECT pb.*, f.name as formulation_name, f.product_id, p.name as product_name, u.username as created_by_username " +
        "FROM production_batches pb " +
        "LEFT JOIN formulations f ON pb.formulation_id = f.id " +
        "LEFT JOIN products p ON f.product_id = p.id " +
        "LEFT JOIN users u ON pb.created_by = u.id " +
        "ORDER BY pb.created_at DESC"
      );
      const result = stmt.all();
      return result;
    } catch (error) {
      console.error("Error listing production batches:", error);
      return [];
    }
  }
  async getStandard(id: number): Promise<any | undefined> {
    try {
      const stmt = sqlite.prepare(
        `SELECT * FROM standards WHERE id = ?`
      );
      const result = stmt.get(id);
      if (!result) return undefined;
      
      // Convert snake_case database fields to camelCase for API response
      return {
        id: result.id,
        code: result.code,
        name: result.name,
        version: result.version,
        productId: result.product_id,
        status: result.status,
        description: result.description,
        details: result.details,
        requirements: result.requirements,
        effectiveDate: result.effective_date,
        expiryDate: result.expiry_date,
        createdBy: result.created_by,
        createdAt: result.created_at,
        approvedBy: result.approved_by,
        approvedAt: result.approved_at,
        formulationId: result.formulation_id,
        formulationIds: result.formulation_ids ? JSON.parse(result.formulation_ids) : undefined
      };
    } catch (error) {
      console.error("Error getting standard:", error);
      return undefined;
    }
  }
  
  async getStandardDocument(id: number): Promise<any | undefined> {
    try {
      const stmt = sqlite.prepare(
        `SELECT * FROM standard_documents WHERE id = ?`
      );
      const result = stmt.get(id);
      if (!result) return undefined;
      
      // Convert snake_case database fields to camelCase for API response
      return {
        id: result.id,
        code: result.code,
        name: result.name,
        version: result.version,
        productId: result.product_id,
        filePath: result.file_path,
        fileName: result.file_name,
        fileType: result.file_type,
        fileSize: result.file_size,
        description: result.description,
        uploadedBy: result.uploaded_by,
        uploadedAt: result.uploaded_at,
        status: result.status
      };
    } catch (error) {
      console.error("Error getting standard document:", error);
      return undefined;
    }
  }

  async getStandardByCode(code: string): Promise<any | undefined> {
    try {
      const stmt = sqlite.prepare(
        `SELECT * FROM standards WHERE code = ?`
      );
      const result = stmt.get(code);
      if (!result) return undefined;
      
      // Convert snake_case database fields to camelCase for API response
      return {
        id: result.id,
        code: result.code,
        name: result.name,
        version: result.version,
        productId: result.product_id,
        status: result.status,
        description: result.description,
        details: result.details,
        effectiveDate: result.effective_date,
        expiryDate: result.expiry_date,
        createdBy: result.created_by,
        createdAt: result.created_at,
        approvedBy: result.approved_by,
        approvedAt: result.approved_at,
        formulationId: result.formulation_id,
        formulationIds: result.formulation_ids ? JSON.parse(result.formulation_ids) : undefined
      };
    } catch (error) {
      console.error("Error getting standard by code:", error);
      return undefined;
    }
  }

  async createStandard(standardData: any): Promise<any> {
    try {
      // Handle optional fields
      const data = {
        code: standardData.code,
        name: standardData.name,
        version: standardData.version || "1.0",
        product_id: standardData.productId || null,
        status: standardData.status || "draft",
        description: standardData.description || null,
        details: standardData.details || null,
        requirements: standardData.requirements || null,
        effective_date: standardData.effectiveDate || null,
        expiry_date: standardData.expiryDate || null,
        created_by: standardData.createdBy,
        created_at: standardData.createdAt || new Date().toISOString(),
        approved_by: null,
        approved_at: null,
        formulation_id: standardData.formulationId || null
        // Chúng ta sẽ xử lý formulationIds riêng, không trực tiếp trong câu lệnh SQL
      };

      // Kiểm tra xem mã tiêu chuẩn đã tồn tại chưa
      const existingStandard = sqlite.prepare(
        `SELECT id FROM standards WHERE code = ?`
      ).get(data.code);

      if (existingStandard) {
        // Nếu mã đã tồn tại, tạo mã mới bằng cách thêm timestamp
        const timestamp = new Date().getTime().toString().slice(-4);
        data.code = `${data.code}-${timestamp}`;
        console.log(`Standard code already exists, creating new code: ${data.code}`);
      }

      const stmt = sqlite.prepare(
        `INSERT INTO standards (
          code, name, version, product_id, status, description, 
          details, requirements, effective_date, expiry_date, created_by, 
          created_at, approved_by, approved_at, formulation_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      
      const result = stmt.run(
        data.code, data.name, data.version, data.product_id, 
        data.status, data.description, data.details, data.requirements,
        data.effective_date, data.expiry_date, data.created_by,
        data.created_at, data.approved_by, data.approved_at,
        data.formulation_id
      );

      // Lưu ID mới được tạo
      const standardId = Number(result.lastInsertRowid);
      
      // Nếu có formulationIds, lưu chúng vào bảng liên kết
      if (standardData.formulationIds && Array.isArray(standardData.formulationIds)) {
        try {
          for (const formulationId of standardData.formulationIds) {
            this.linkStandardToFormulation(standardId, formulationId);
          }
        } catch (linkError) {
          console.error("Error linking standard to formulations:", linkError);
          // Không làm gián đoạn quy trình, tiếp tục xử lý
        }
      }

      // Convert snake_case to camelCase for the response
      return {
        id: standardId,
        code: data.code,
        name: data.name,
        version: data.version,
        productId: data.product_id,
        status: data.status,
        description: data.description,
        details: data.details,
        requirements: data.requirements,
        effectiveDate: data.effective_date,
        expiryDate: data.expiry_date,
        createdBy: data.created_by,
        createdAt: new Date(data.created_at),
        approvedBy: data.approved_by,
        approvedAt: data.approved_at,
        formulationId: data.formulation_id,
        formulationIds: standardData.formulationIds || []
      };
    } catch (error) {
      console.error("Error creating standard:", error);
      throw error;
    }
  }

  async updateStandard(id: number, updates: any): Promise<any> {
    try {
      if (Object.keys(updates).length === 0) {
        return this.getStandard(id);
      }

      // Xử lý formulationIds riêng nếu có trong updates
      const formulationIds = updates.formulationIds;
      delete updates.formulationIds;

      // Convert camelCase to snake_case for DB operations
      const snakeCaseUpdates: Record<string, any> = {};
      if (updates.code !== undefined) snakeCaseUpdates.code = updates.code;
      if (updates.name !== undefined) snakeCaseUpdates.name = updates.name;
      if (updates.version !== undefined) snakeCaseUpdates.version = updates.version;
      if (updates.productId !== undefined) snakeCaseUpdates.product_id = updates.productId;
      if (updates.status !== undefined) snakeCaseUpdates.status = updates.status;
      if (updates.description !== undefined) snakeCaseUpdates.description = updates.description;
      if (updates.details !== undefined) snakeCaseUpdates.details = updates.details;
      if (updates.effectiveDate !== undefined) snakeCaseUpdates.effective_date = updates.effectiveDate;
      if (updates.expiryDate !== undefined) snakeCaseUpdates.expiry_date = updates.expiryDate;
      if (updates.approvedBy !== undefined) snakeCaseUpdates.approved_by = updates.approvedBy;
      if (updates.approvedAt !== undefined) snakeCaseUpdates.approved_at = updates.approvedAt;
      if (updates.formulationId !== undefined) snakeCaseUpdates.formulation_id = updates.formulationId;
      if (updates.requirements !== undefined) snakeCaseUpdates.requirements = updates.requirements;

      // Build update SQL query
      const setClauses = Object.keys(snakeCaseUpdates)
        .map(key => `${key} = ?`)
        .join(", ");
      
      if (setClauses.length === 0 && !formulationIds) {
        return this.getStandard(id);
      }

      // Nếu có các trường cần cập nhật trong bảng standards, thực hiện cập nhật
      if (setClauses.length > 0) {
        const values = [...Object.values(snakeCaseUpdates), id];
        
        const stmt = sqlite.prepare(
          `UPDATE standards SET ${setClauses} WHERE id = ?`
        );
        
        stmt.run(...values);
      }

      // Xử lý cập nhật formulationIds nếu có
      if (formulationIds && Array.isArray(formulationIds)) {
        try {
          // Đầu tiên, xóa tất cả các liên kết hiện tại
          const deleteStmt = sqlite.prepare(
            `DELETE FROM standard_formulations WHERE standard_id = ?`
          );
          deleteStmt.run(id);
          
          // Sau đó thêm các liên kết mới
          for (const formulationId of formulationIds) {
            this.linkStandardToFormulation(id, formulationId);
          }
        } catch (linkError) {
          console.error("Error updating standard formulation links:", linkError);
          // Không ngắt quá trình cập nhật
        }
      }

      return this.getStandard(id);
    } catch (error) {
      console.error("Error updating standard:", error);
      return undefined;
    }
  }

  async listStandards(): Promise<any[]> {
    try {
      const stmt = sqlite.prepare(
        `SELECT * FROM standards ORDER BY created_at DESC`
      );
      const rawResults = stmt.all();
      if (!rawResults || !Array.isArray(rawResults)) return [];
      
      // Convert each result to have camelCase properties
      return rawResults.map(result => ({
        id: result.id,
        code: result.code,
        name: result.name,
        version: result.version,
        productId: result.product_id,
        status: result.status,
        description: result.description,
        requirements: result.requirements,
        details: result.details,
        effectiveDate: result.effective_date,
        expiryDate: result.expiry_date,
        createdBy: result.created_by,
        createdAt: result.created_at,
        approvedBy: result.approved_by,
        approvedAt: result.approved_at,
        formulationId: result.formulation_id,
        formulationIds: result.formulation_ids ? JSON.parse(result.formulation_ids) : undefined
      }));
    } catch (error) {
      console.error("Error listing standards:", error);
      return [];
    }
  }

  async getStandardsByProduct(productId: number): Promise<any[]> {
    try {
      const stmt = sqlite.prepare(
        `SELECT * FROM standards WHERE product_id = ? ORDER BY created_at DESC`
      );
      const rawResults = stmt.all(productId);
      if (!rawResults || !Array.isArray(rawResults)) return [];
      
      // Convert each result to have camelCase properties
      return rawResults.map(result => ({
        id: result.id,
        code: result.code,
        name: result.name,
        version: result.version,
        productId: result.product_id,
        status: result.status,
        requirements: result.requirements,
        description: result.description,
        details: result.details,
        effectiveDate: result.effective_date,
        expiryDate: result.expiry_date,
        createdBy: result.created_by,
        createdAt: result.created_at,
        approvedBy: result.approved_by,
        approvedAt: result.approved_at,
        formulationId: result.formulation_id,
        formulationIds: result.formulation_ids ? JSON.parse(result.formulation_ids) : undefined
      }));
    } catch (error) {
      console.error("Error getting standards by product:", error);
      return [];
    }
  }
  async getTestMethod(id: number) { 
    try {
      const stmt = sqlite.prepare(`
        SELECT * FROM test_methods WHERE id = ?
      `);
      return stmt.get(id);
    } catch (error) {
      console.error('Error getting test method:', error);
      return undefined;
    }
  }
  
  async getTestMethodsByStandard(standardId: number) { 
    try {
      // Check if test_methods table exists
      const tableExistsQuery = sqlite.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='test_methods'"
      );
      const tableExists = tableExistsQuery.get();
      
      if (!tableExists) {
        console.log('Creating test_methods table...');
        sqlite.exec(`
          CREATE TABLE IF NOT EXISTS test_methods (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            standard_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            requirements TEXT,
            details TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (standard_id) REFERENCES standards(id)
          )
        `);
      }
      
      const stmt = sqlite.prepare(`
        SELECT * FROM test_methods WHERE standard_id = ?
      `);
      const methods = stmt.all(standardId);
      
      return methods.map(method => ({
        id: method.id,
        standardId: method.standard_id,
        name: method.name,
        requirements: method.requirements,
        details: method.details,
        createdAt: method.created_at
      }));
    } catch (error) {
      console.error('Error getting test methods for standard:', error);
      return [];
    }
  }
  
  async getTestMethodMaterials(testMethodId: number) { return []; }
  
  async createTestMethod(methodData: any) { 
    try {
      // Check if test_methods table exists
      const tableExistsQuery = sqlite.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='test_methods'"
      );
      const tableExists = tableExistsQuery.get();
      
      if (!tableExists) {
        console.log('Creating test_methods table...');
        sqlite.exec(`
          CREATE TABLE IF NOT EXISTS test_methods (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            standard_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            requirements TEXT,
            details TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (standard_id) REFERENCES standards(id)
          )
        `);
      }
      
      const stmt = sqlite.prepare(`
        INSERT INTO test_methods (standard_id, name, requirements, details)
        VALUES (?, ?, ?, ?)
      `);
      
      const result = stmt.run(
        methodData.standardId,
        methodData.name,
        methodData.requirements || '',
        methodData.details || ''
      );
      
      if (!result.lastInsertRowid) {
        throw new Error('Failed to create test method');
      }
      
      return {
        id: Number(result.lastInsertRowid),
        standardId: methodData.standardId,
        name: methodData.name,
        requirements: methodData.requirements || '',
        details: methodData.details || '',
        createdAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error creating test method:', error);
      return { id: 0 } as any;
    }
  }
  
  async deleteTestMethodsByStandard(standardId: number): Promise<boolean> {
    try {
      // Check if test_methods table exists
      const tableExistsQuery = sqlite.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='test_methods'"
      );
      const tableExists = tableExistsQuery.get();
      
      if (!tableExists) {
        return true; // Không có bảng, không cần xóa
      }
      
      const stmt = sqlite.prepare(`
        DELETE FROM test_methods WHERE standard_id = ?
      `);
      
      stmt.run(standardId);
      return true;
    } catch (error) {
      console.error('Error deleting test methods:', error);
      return false;
    }
  }
  
  async unlinkAllFormulationsFromStandard(standardId: number): Promise<boolean> {
    try {
      // Check if standard_formulations table exists
      const tableExistsQuery = sqlite.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='standard_formulations'"
      );
      const tableExists = tableExistsQuery.get();
      
      if (!tableExists) {
        return true; // Không có bảng, không cần xóa
      }
      
      const stmt = sqlite.prepare(`
        DELETE FROM standard_formulations WHERE standard_id = ?
      `);
      
      stmt.run(standardId);
      return true;
    } catch (error) {
      console.error('Error unlinking formulations from standard:', error);
      return false;
    }
  }
  
  async deleteStandard(id: number): Promise<boolean> {
    try {
      // Xóa trước các liên kết và test methods
      await this.deleteTestMethodsByStandard(id);
      await this.unlinkAllFormulationsFromStandard(id);
      
      // Sau đó xóa tiêu chuẩn
      const stmt = sqlite.prepare(`
        DELETE FROM standards WHERE id = ?
      `);
      
      const result = stmt.run(id);
      return result.changes > 0;
    } catch (error) {
      console.error('Error deleting standard:', error);
      return false;
    }
  }
  async getInventoryItem(id: number): Promise<InventoryItem | undefined> {
    try {
      const stmt = sqlite.prepare(`SELECT * FROM inventory_items WHERE id = ?`);
      const result = stmt.get(id) as InventoryItem;
      return result || undefined;
    } catch (error) {
      console.error("Error getting inventory item:", error);
      return undefined;
    }
  }

  async createInventoryItem(item: InsertInventoryItem): Promise<InventoryItem> {
    try {
      const columns = Object.keys(item).map(this.toSnakeCase).join(", ");
      const placeholders = Object.keys(item).map(() => "?").join(", ");
      const values = Object.values(item);

      const stmt = sqlite.prepare(
        `INSERT INTO inventory_items (${columns}) VALUES (${placeholders})`
      );
      const result = stmt.run(...values);

      if (result.lastInsertRowid) {
        return {
          id: result.lastInsertRowid as number,
          ...item,
          createdAt: new Date()
        };
      }
      throw new Error("Failed to create inventory item");
    } catch (error) {
      console.error("Error creating inventory item:", error);
      throw error;
    }
  }

  async updateInventoryItem(id: number, updates: Partial<InventoryItem>): Promise<InventoryItem | undefined> {
    try {
      // Remove id from updates if it exists
      const { id: _, ...updateData } = updates;
      
      if (Object.keys(updateData).length === 0) {
        return this.getInventoryItem(id);
      }

      const setClause = Object.keys(updateData)
        .map(key => `${this.toSnakeCase(key)} = ?`)
        .join(", ");
      const values = [...Object.values(updateData), id];

      const stmt = sqlite.prepare(
        `UPDATE inventory_items SET ${setClause} WHERE id = ?`
      );
      const result = stmt.run(...values);

      if (result.changes > 0) {
        return this.getInventoryItem(id);
      }
      return undefined;
    } catch (error) {
      console.error("Error updating inventory item:", error);
      return undefined;
    }
  }

  async listInventoryItems(): Promise<any[]> {
    try {
      // Truy vấn từ các bảng riêng biệt và ghép lại
      // Lấy từ bảng chemicals
      const chemicalStmt = sqlite.prepare(`
        SELECT id, code, name, 'chemical' as type, 'active' as status, 
               note as description, origin as location, '0' as quantity, 'g' as unit,
               created_at as createdAt, created_by as createdBy, 
               open_date as openDate, opener as openedBy,
               entry_date as entryDate, batch_number as batchNumber,
               expiry_date as expiryDate, specification, 
               created_by as managerId, 'Chất hóa học' as category
        FROM chemicals
      `);
      
      // Lấy từ bảng equipment
      const equipmentStmt = sqlite.prepare(`
        SELECT id, code, name, 'equipment' as type, status, 
               note as description, note as location, '1' as quantity, 'chiếc' as unit,
               created_at as createdAt, created_by as createdBy,
               calibration_frequency as frequency, responsible_person as responsiblePerson,
               calibration_date as calibrationDate, maintenance_date as maintenanceDate,
               created_by as managerId, 'Thiết bị' as category
        FROM equipment
      `);
      
      // Lấy từ bảng reference_standards
      const standardsStmt = sqlite.prepare(`
        SELECT id, code, name, 'reference' as type, status, 
               note as description, note as location, '0' as quantity, 'g' as unit, 
               created_at as createdAt, created_by as createdBy,
               purity, lot_number as lotNumber, 
               expiry_date as expiryDate, 
               open_date as openDate, created_by as managerId, 'Chất đối chiếu' as category
        FROM reference_standards
      `);
      
      // Lấy từ bảng standard_solutions
      const solutionsStmt = sqlite.prepare(`
        SELECT id, code, name, 'solution' as type, 'active' as status, 
               notes as description, expiryPeriod as location, '0' as quantity, 'ml' as unit,
               createdAt, createdBy, 
               expiryDate, preparedDate, preparedBy, expiryPeriod,
               usagePeriod, verifier1, verificationDate1, createdBy as managerId, 'Dung dịch chuẩn' as category
        FROM standard_solutions
      `);
      
      // Lấy từ bảng prepared_reagents
      const reagentsStmt = sqlite.prepare(`
        SELECT id, code, name, 'reagent' as type, 'active' as status, 
               notes as description, expiryMDA as location, '0' as quantity, 'ml' as unit,
               createdAt, createdBy, 
               expiryDate, prepDate as preparedDate, maker as preparedBy,
               tester1, testDate1, expiryMDA, expiryCode, createdBy as managerId, 'Thuốc thử pha sẵn' as category
        FROM prepared_reagents
      `);
      
      // Thực thi các truy vấn và kết hợp kết quả
      const chemicals = chemicalStmt.all() || [];
      const equipment = equipmentStmt.all() || [];
      const standards = standardsStmt.all() || [];
      const solutions = solutionsStmt.all() || [];
      const reagents = reagentsStmt.all() || [];
      
      // Kết hợp tất cả các kết quả
      const allItems = [...chemicals, ...equipment, ...standards, ...solutions, ...reagents];
      
      // Thêm trường QR code URL cho mỗi item
      const itemsWithQR = allItems.map(item => {
        if (item) {
          return {
            ...item,
            qrCodeUrl: `/api/qrcode/${item.type}/${item.id}`,
            manager: item.responsiblePerson || 'Chưa phân công'
          };
        }
        return null;
      }).filter(Boolean);
      
      return itemsWithQR;
    } catch (error) {
      console.error("Error listing inventory items:", error);
      return [];
    }
  }

  async getInventoryItemsByType(type: string): Promise<InventoryItem[]> {
    try {
      // Xác định bảng dựa vào type
      let tableName = '';
      
      switch (type) {
        case 'chemical':
          tableName = 'chemicals';
          break;
        case 'equipment':
          tableName = 'equipment';
          break;
        case 'reference':
          tableName = 'reference_standards';
          break;
        case 'solution':
          tableName = 'standard_solutions';
          break;
        case 'reagent':
          tableName = 'prepared_reagents';
          break;
        default:
          return [];
      }
      
      // Tạo truy vấn tương ứng với loại
      const stmt = sqlite.prepare(`SELECT * FROM ${tableName}`);
      const items = stmt.all() || [];
      
      // Chuyển đổi kết quả sang định dạng InventoryItem
      return items.map(item => {
        // Kiểm tra xem item có cột createdAt hay created_at
        const createdAtValue = item.createdAt || item.created_at || new Date();
        const createdByValue = item.createdBy || item.created_by || 1;
        
        return {
          id: item.id,
          code: item.code,
          name: item.name,
          type: type,
          status: item.status || 'active',
          description: null,
          location: item.location || null,
          quantity: item.quantity || null,
          unit: item.unit || null,
          createdAt: createdAtValue,
          createdBy: createdByValue,
          lastUpdated: null,
          details: null
        };
      }) as InventoryItem[];
    } catch (error) {
      console.error(`Error getting inventory items by type ${type}:`, error);
      return [];
    }
  }

  async getChemical(id: number): Promise<Chemical | undefined> {
    try {
      const stmt = sqlite.prepare(`SELECT * FROM chemicals WHERE id = ?`);
      const result = stmt.get(id) as Chemical;
      return result || undefined;
    } catch (error) {
      console.error("Error getting chemical:", error);
      return undefined;
    }
  }

  async getChemicalByInventoryId(inventoryItemId: number): Promise<Chemical | undefined> {
    try {
      const stmt = sqlite.prepare(`SELECT * FROM chemicals WHERE inventory_item_id = ?`);
      const result = stmt.get(inventoryItemId) as Chemical;
      return result || undefined;
    } catch (error) {
      console.error("Error getting chemical by inventory ID:", error);
      return undefined;
    }
  }

  async createChemical(chemical: Omit<Chemical, 'id'>): Promise<Chemical> {
    try {
      // Map frontend field names to database column names
      const fieldMapping: Record<string, string> = {
        'name': 'name',
        'code': 'code',
        'ngaynhap': 'entry_date',
        'quycach': 'specification',
        'xuatxu': 'origin',
        'solo': 'batch_number',
        'hamluong': 'concentration',
        'HD': 'expiry_date',
        'delivery_man': 'delivery_person',
        'receiver': 'receiver', 
        'chaiso': 'bottle_number',
        'ngaymo': 'open_date',
        'nguoimo': 'opener',
        'note': 'note',
        'Sub': 'sub_code',
        'state': 'status',
        'totalinmonth': 'total_in_month',
        'inventory': 'inventory',
        'createdAt': 'created_at',
        'createdBy': 'created_by'
      };
      
      // Kiểm tra và làm sạch dữ liệu đầu vào
      // Đảm bảo name và code đều tồn tại và không phải chuỗi trống
      if (!chemical.name || !chemical.code || 
          (typeof chemical.name === 'string' && chemical.name.trim() === '') || 
          (typeof chemical.code === 'string' && chemical.code.trim() === '')) {
        throw new Error("Name and code are required fields and cannot be empty");
      }
      
      // Làm sạch đối tượng để loại bỏ các thuộc tính rỗng
      const cleanedChemical: Record<string, any> = {};
      Object.entries(chemical).forEach(([key, value]) => {
        // Bỏ qua thuộc tính rỗng hoặc keys rỗng
        if (value === undefined || value === null || value === '' || key === '') {
          return;
        }
        cleanedChemical[key] = value;
      });
      
      // Prepare data for insertion
      const mappedData: Record<string, any> = {};
      
      // For each input field, map to the database column
      Object.entries(cleanedChemical).forEach(([key, value]) => {
        // Handle dates: convert Date objects to ISO strings
        if (value instanceof Date) {
          value = value.toISOString();
        }
        
        const dbColumn = fieldMapping[key];
        if (dbColumn) {
          mappedData[dbColumn] = value;
        } else if (key !== '') {
          // Keep as is if no mapping exists and key is not empty
          mappedData[key] = value;
        }
      });
      
      // Ensure there's a created_by field
      if (!mappedData.created_by) {
        mappedData.created_by = 1; // Default to admin if not specified
      }
      
      // Set default status if not provided
      if (!mappedData.status) {
        mappedData.status = 'active';
      }
      
      // Set created_at if not provided
      if (!mappedData.created_at) {
        mappedData.created_at = new Date().toISOString();
      }
      
      // Quote column names to handle potential SQLite reserved words or special characters
      const columns = Object.keys(mappedData).map(col => `"${col}"`).join(", ");
      const placeholders = Object.keys(mappedData).map(() => "?").join(", ");
      const values = Object.values(mappedData);

      // Debug log to inspect the query
      console.log(`SQL Query: INSERT INTO chemicals (${columns}) VALUES (${placeholders})`);
      console.log("Values:", JSON.stringify(values));

      const stmt = sqlite.prepare(
        `INSERT INTO chemicals (${columns}) VALUES (${placeholders})`
      );
      const result = stmt.run(...values);

      if (result.lastInsertRowid) {
        return {
          id: result.lastInsertRowid as number,
          ...chemical
        };
      }
      throw new Error("Failed to create chemical");
    } catch (error) {
      console.error("Error creating chemical:", error);
      throw error;
    }
  }

  async updateChemical(id: number, updates: Partial<Chemical>): Promise<Chemical | undefined> {
    try {
      // Map frontend field names to database column names
      const fieldMapping: Record<string, string> = {
        'name': 'name',
        'code': 'code',
        'ngaynhap': 'entry_date',
        'quycach': 'specification',
        'xuatxu': 'origin',
        'solo': 'batch_number',
        'hamluong': 'concentration',
        'HD': 'expiry_date',
        'delivery_man': 'delivery_person',
        'receiver': 'receiver', 
        'chaiso': 'bottle_number',
        'ngaymo': 'open_date',
        'nguoimo': 'opener',
        'note': 'note',
        'Sub': 'sub_code',
        'state': 'status',
        'totalinmonth': 'total_in_month',
        'inventory': 'inventory',
        'createdAt': 'created_at',
        'createdBy': 'created_by'
      };
      
      // Remove id from updates if it exists
      const { id: _, ...updateData } = updates;
      
      if (Object.keys(updateData).length === 0) {
        return this.getChemical(id);
      }

      // Prepare data for update
      const mappedData: Record<string, any> = {};
      
      // For each input field, map to the database column
      Object.entries(updateData).forEach(([key, value]) => {
        // Handle dates: convert Date objects to ISO strings
        if (value instanceof Date) {
          value = value.toISOString();
        }
        
        // Skip undefined values and empty keys
        if (value === undefined || key === '') {
          return;
        }
        
        const dbColumn = fieldMapping[key];
        if (dbColumn) {
          mappedData[dbColumn] = value;
        } else if (key !== '') {
          // Keep as is if no mapping exists and key is not empty
          mappedData[key] = value;
        }
      });
      
      // If no fields to update after filtering, return the existing chemical
      if (Object.keys(mappedData).length === 0) {
        return this.getChemical(id);
      }

      const setClause = Object.keys(mappedData)
        .map(key => `"${key}" = ?`)
        .join(", ");
      const values = [...Object.values(mappedData), id];

      // Debug log to inspect the query
      console.log(`SQL Query: UPDATE chemicals SET ${setClause} WHERE id = ?`);
      console.log("Values:", JSON.stringify(values));

      const stmt = sqlite.prepare(
        `UPDATE chemicals SET ${setClause} WHERE id = ?`
      );
      const result = stmt.run(...values);

      if (result.changes > 0) {
        return this.getChemical(id);
      }
      return undefined;
    } catch (error) {
      console.error("Error updating chemical:", error);
      return undefined;
    }
  }
  
  async deleteChemical(id: number): Promise<boolean> {
    try {
      const stmt = sqlite.prepare('DELETE FROM chemicals WHERE id = ?');
      const result = stmt.run(id);
      
      return result.changes > 0;
    } catch (error) {
      console.error("Error deleting chemical:", error);
      return false;
    }
  }
  
  async getChemicalByCode(code: string): Promise<any> {
    try {
      const stmt = sqlite.prepare(`SELECT * FROM chemicals WHERE code = ?`);
      const result = stmt.get(code);
      return result || undefined;
    } catch (error) {
      console.error("Error getting chemical by code:", error);
      return undefined;
    }
  }
  
  async getChemicalBottles(chemicalId: number): Promise<any[]> {
    try {
      const stmt = sqlite.prepare(`
        SELECT * FROM chemical_bottles 
        WHERE chemical_id = ? 
        ORDER BY bottle_number ASC
      `);
      const bottles = stmt.all(chemicalId) as any[];
      return bottles || [];
    } catch (error) {
      console.error("Error getting chemical bottles:", error);
      return [];
    }
  }
  
  async getChemicalBottle(id: number): Promise<any> {
    try {
      const stmt = sqlite.prepare(`SELECT * FROM chemical_bottles WHERE id = ?`);
      const result = stmt.get(id);
      return result || undefined;
    } catch (error) {
      console.error("Error getting chemical bottle:", error);
      return undefined;
    }
  }

  async createChemicalBottle(bottleData: any): Promise<any> {
    try {
      // Kiểm tra dữ liệu bắt buộc
      if (!bottleData.chemical_id) {
        throw new Error("chemical_id is required");
      }
      
      const columns = Object.keys(bottleData).map(col => `"${col}"`).join(", ");
      const placeholders = Object.keys(bottleData).map(() => "?").join(", ");
      const values = Object.values(bottleData);

      const stmt = sqlite.prepare(
        `INSERT INTO chemical_bottles (${columns}) VALUES (${placeholders})`
      );
      const result = stmt.run(...values);

      if (result.lastInsertRowid) {
        return {
          id: result.lastInsertRowid as number,
          ...bottleData
        };
      }
      throw new Error("Failed to create chemical bottle");
    } catch (error) {
      console.error("Error creating chemical bottle:", error);
      throw error;
    }
  }
  
  async updateChemicalBottle(id: number, updates: any): Promise<any> {
    try {
      // Remove id from updates if it exists
      const { id: _, ...updateData } = updates;
      
      if (Object.keys(updateData).length === 0) {
        return this.getChemicalBottle(id);
      }

      const setClause = Object.keys(updateData)
        .map(key => `"${key}" = ?`)
        .join(", ");
      const values = [...Object.values(updateData), id];

      const stmt = sqlite.prepare(
        `UPDATE chemical_bottles SET ${setClause} WHERE id = ?`
      );
      const result = stmt.run(...values);

      if (result.changes > 0) {
        return this.getChemicalBottle(id);
      }
      return undefined;
    } catch (error) {
      console.error("Error updating chemical bottle:", error);
      return undefined;
    }
  }
  
  async deleteChemicalBottle(id: number): Promise<boolean> {
    try {
      const stmt = sqlite.prepare('DELETE FROM chemical_bottles WHERE id = ?');
      const result = stmt.run(id);
      
      return result.changes > 0;
    } catch (error) {
      console.error("Error deleting chemical bottle:", error);
      return false;
    }
  }

  async getEquipment(id: number): Promise<Equipment | undefined> {
    try {
      const stmt = sqlite.prepare(`SELECT * FROM equipment WHERE id = ?`);
      const result = stmt.get(id) as Equipment;
      return result || undefined;
    } catch (error) {
      console.error("Error getting equipment:", error);
      return undefined;
    }
  }

  async getEquipmentByInventoryId(inventoryItemId: number): Promise<Equipment | undefined> {
    try {
      const stmt = sqlite.prepare(`SELECT * FROM equipment WHERE inventory_item_id = ?`);
      const result = stmt.get(inventoryItemId) as Equipment;
      return result || undefined;
    } catch (error) {
      console.error("Error getting equipment by inventory ID:", error);
      return undefined;
    }
  }

  async createEquipment(equipment: Omit<Equipment, 'id'>): Promise<Equipment> {
    try {
      const columns = Object.keys(equipment).map(this.toSnakeCase).join(", ");
      const placeholders = Object.keys(equipment).map(() => "?").join(", ");
      const values = Object.values(equipment);

      const stmt = sqlite.prepare(
        `INSERT INTO equipment (${columns}) VALUES (${placeholders})`
      );
      const result = stmt.run(...values);

      if (result.lastInsertRowid) {
        return {
          id: result.lastInsertRowid as number,
          ...equipment
        };
      }
      throw new Error("Failed to create equipment");
    } catch (error) {
      console.error("Error creating equipment:", error);
      throw error;
    }
  }

  async updateEquipment(id: number, updates: Partial<Equipment>): Promise<Equipment | undefined> {
    try {
      // Remove id from updates if it exists
      const { id: _, ...updateData } = updates;
      
      if (Object.keys(updateData).length === 0) {
        return this.getEquipment(id);
      }

      const setClause = Object.keys(updateData)
        .map(key => `${this.toSnakeCase(key)} = ?`)
        .join(", ");
      const values = [...Object.values(updateData), id];

      const stmt = sqlite.prepare(
        `UPDATE equipment SET ${setClause} WHERE id = ?`
      );
      const result = stmt.run(...values);

      if (result.changes > 0) {
        return this.getEquipment(id);
      }
      return undefined;
    } catch (error) {
      console.error("Error updating equipment:", error);
      return undefined;
    }
  }
  
  async deleteEquipment(id: number): Promise<boolean> {
    try {
      const transaction = sqlite.transaction(() => {
        // First delete from equipment
        const stmt1 = sqlite.prepare('DELETE FROM equipment WHERE id = ?');
        stmt1.run(id);
        
        // Then delete from inventory_items
        const stmt2 = sqlite.prepare('DELETE FROM inventory_items WHERE id = ?');
        stmt2.run(id);
        
        return true;
      });
      
      return transaction();
    } catch (error) {
      console.error("Error deleting equipment:", error);
      return false;
    }
  }

  async getReferenceStandard(id: number): Promise<ReferenceStandard | undefined> {
    try {
      const stmt = sqlite.prepare(`SELECT * FROM reference_standards WHERE id = ?`);
      const result = stmt.get(id) as ReferenceStandard;
      return result || undefined;
    } catch (error) {
      console.error("Error getting reference standard:", error);
      return undefined;
    }
  }

  async getReferenceStandardByInventoryId(inventoryItemId: number): Promise<ReferenceStandard | undefined> {
    try {
      const stmt = sqlite.prepare(`SELECT * FROM reference_standards WHERE inventory_item_id = ?`);
      const result = stmt.get(inventoryItemId) as ReferenceStandard;
      return result || undefined;
    } catch (error) {
      console.error("Error getting reference standard by inventory ID:", error);
      return undefined;
    }
  }

  async createReferenceStandard(standard: Omit<ReferenceStandard, 'id'>): Promise<ReferenceStandard> {
    try {
      const columns = Object.keys(standard).map(this.toSnakeCase).join(", ");
      const placeholders = Object.keys(standard).map(() => "?").join(", ");
      const values = Object.values(standard);

      const stmt = sqlite.prepare(
        `INSERT INTO reference_standards (${columns}) VALUES (${placeholders})`
      );
      const result = stmt.run(...values);

      if (result.lastInsertRowid) {
        return {
          id: result.lastInsertRowid as number,
          ...standard
        };
      }
      throw new Error("Failed to create reference standard");
    } catch (error) {
      console.error("Error creating reference standard:", error);
      throw error;
    }
  }

  async updateReferenceStandard(id: number, updates: Partial<ReferenceStandard>): Promise<ReferenceStandard | undefined> {
    try {
      // Remove id from updates if it exists
      const { id: _, ...updateData } = updates;
      
      if (Object.keys(updateData).length === 0) {
        return this.getReferenceStandard(id);
      }

      const setClause = Object.keys(updateData)
        .map(key => `${this.toSnakeCase(key)} = ?`)
        .join(", ");
      const values = [...Object.values(updateData), id];

      const stmt = sqlite.prepare(
        `UPDATE reference_standards SET ${setClause} WHERE id = ?`
      );
      const result = stmt.run(...values);

      if (result.changes > 0) {
        return this.getReferenceStandard(id);
      }
      return undefined;
    } catch (error) {
      console.error("Error updating reference standard:", error);
      return undefined;
    }
  }
  
  async deleteReferenceStandard(id: number): Promise<boolean> {
    try {
      const transaction = sqlite.transaction(() => {
        // First delete from reference_standards
        const stmt1 = sqlite.prepare('DELETE FROM reference_standards WHERE id = ?');
        stmt1.run(id);
        
        // Then delete from inventory_items
        const stmt2 = sqlite.prepare('DELETE FROM inventory_items WHERE id = ?');
        stmt2.run(id);
        
        return true;
      });
      
      return transaction();
    } catch (error) {
      console.error("Error deleting reference standard:", error);
      return false;
    }
  }
  
  // Standard solution methods
  async getStandardSolution(id: number): Promise<any> {
    try {
      const stmt = sqlite.prepare(`SELECT * FROM standard_solutions WHERE id = ?`);
      const result = stmt.get(id);
      return result || undefined;
    } catch (error) {
      console.error("Error getting standard solution:", error);
      return undefined;
    }
  }
  
  async getStandardSolutionByInventoryId(inventoryItemId: number): Promise<any> {
    try {
      const stmt = sqlite.prepare(`SELECT * FROM standard_solutions WHERE id = ?`);
      const result = stmt.get(inventoryItemId);
      return result || undefined;
    } catch (error) {
      console.error("Error getting standard solution by inventory ID:", error);
      return undefined;
    }
  }
  
  async createStandardSolution(solution: any): Promise<any> {
    try {
      const columns = Object.keys(solution).map(this.toSnakeCase).join(", ");
      const placeholders = Object.keys(solution).map(() => "?").join(", ");
      const values = Object.values(solution);

      const stmt = sqlite.prepare(
        `INSERT INTO standard_solutions (${columns}) VALUES (${placeholders})`
      );
      const result = stmt.run(...values);

      if (result.lastInsertRowid) {
        return {
          id: result.lastInsertRowid as number,
          ...solution
        };
      }
      throw new Error("Failed to create standard solution");
    } catch (error) {
      console.error("Error creating standard solution:", error);
      throw error;
    }
  }
  
  async updateStandardSolution(id: number, updates: any): Promise<any> {
    try {
      // Remove id from updates if it exists
      const { id: _, ...updateData } = updates;
      
      if (Object.keys(updateData).length === 0) {
        return this.getStandardSolution(id);
      }

      const setClause = Object.keys(updateData)
        .map(key => `${this.toSnakeCase(key)} = ?`)
        .join(", ");
      const values = [...Object.values(updateData), id];

      const stmt = sqlite.prepare(
        `UPDATE standard_solutions SET ${setClause} WHERE id = ?`
      );
      const result = stmt.run(...values);

      if (result.changes > 0) {
        return this.getStandardSolution(id);
      }
      return undefined;
    } catch (error) {
      console.error("Error updating standard solution:", error);
      return undefined;
    }
  }
  
  async deleteStandardSolution(id: number): Promise<boolean> {
    try {
      const transaction = sqlite.transaction(() => {
        // First delete from standard_solutions
        const stmt1 = sqlite.prepare('DELETE FROM standard_solutions WHERE id = ?');
        stmt1.run(id);
        
        // Then delete from inventory_items
        const stmt2 = sqlite.prepare('DELETE FROM inventory_items WHERE id = ?');
        stmt2.run(id);
        
        return true;
      });
      
      return transaction();
    } catch (error) {
      console.error("Error deleting standard solution:", error);
      return false;
    }
  }
  
  // Prepared reagent methods
  async getPreparedReagent(id: number): Promise<any> {
    try {
      const stmt = sqlite.prepare(`SELECT * FROM prepared_reagents WHERE id = ?`);
      const result = stmt.get(id);
      return result || undefined;
    } catch (error) {
      console.error("Error getting prepared reagent:", error);
      return undefined;
    }
  }
  
  async getPreparedReagentByInventoryId(inventoryItemId: number): Promise<any> {
    try {
      const stmt = sqlite.prepare(`SELECT * FROM prepared_reagents WHERE id = ?`);
      const result = stmt.get(inventoryItemId);
      return result || undefined;
    } catch (error) {
      console.error("Error getting prepared reagent by inventory ID:", error);
      return undefined;
    }
  }
  
  async createPreparedReagent(reagent: any): Promise<any> {
    try {
      const columns = Object.keys(reagent).map(this.toSnakeCase).join(", ");
      const placeholders = Object.keys(reagent).map(() => "?").join(", ");
      const values = Object.values(reagent);

      const stmt = sqlite.prepare(
        `INSERT INTO prepared_reagents (${columns}) VALUES (${placeholders})`
      );
      const result = stmt.run(...values);

      if (result.lastInsertRowid) {
        return {
          id: result.lastInsertRowid as number,
          ...reagent
        };
      }
      throw new Error("Failed to create prepared reagent");
    } catch (error) {
      console.error("Error creating prepared reagent:", error);
      throw error;
    }
  }
  
  async updatePreparedReagent(id: number, updates: any): Promise<any> {
    try {
      // Remove id from updates if it exists
      const { id: _, ...updateData } = updates;
      
      if (Object.keys(updateData).length === 0) {
        return this.getPreparedReagent(id);
      }

      const setClause = Object.keys(updateData)
        .map(key => `${this.toSnakeCase(key)} = ?`)
        .join(", ");
      const values = [...Object.values(updateData), id];

      const stmt = sqlite.prepare(
        `UPDATE prepared_reagents SET ${setClause} WHERE id = ?`
      );
      const result = stmt.run(...values);

      if (result.changes > 0) {
        return this.getPreparedReagent(id);
      }
      return undefined;
    } catch (error) {
      console.error("Error updating prepared reagent:", error);
      return undefined;
    }
  }
  
  async deletePreparedReagent(id: number): Promise<boolean> {
    try {
      const transaction = sqlite.transaction(() => {
        // First delete from prepared_reagents
        const stmt1 = sqlite.prepare('DELETE FROM prepared_reagents WHERE id = ?');
        stmt1.run(id);
        
        // Then delete from inventory_items
        const stmt2 = sqlite.prepare('DELETE FROM inventory_items WHERE id = ?');
        stmt2.run(id);
        
        return true;
      });
      
      return transaction();
    } catch (error) {
      console.error("Error deleting prepared reagent:", error);
      return false;
    }
  }
  
  // Get logs for a specific inventory item
  async getInventoryItemLogs(itemId: number, limit: number = 50): Promise<any[]> {
    try {
      const stmt = sqlite.prepare(`
        SELECT activity_logs.*, users.username, users."fullName" 
        FROM activity_logs
        LEFT JOIN users ON activity_logs.userId = users.id
        WHERE entity_type = 'inventory_item'
        AND json_extract(details, '$.itemId') = ?
        ORDER BY "createdAt" DESC
        LIMIT ?
      `);
      
      return stmt.all(itemId, limit);
    } catch (error) {
      console.error("Error getting inventory item logs:", error);
      return [];
    }
  }
  
  // Get inventory assignments for a user
  async getInventoryAssignments(userId: number): Promise<string[]> {
    try {
      const stmt = sqlite.prepare(`
        SELECT sections FROM inventory_assignments
        WHERE userId = ?
      `);
      
      const result = stmt.get(userId);
      if (!result) return [];
      
      // Parse the JSON string of sections
      return JSON.parse(result.sections);
    } catch (error) {
      console.error("Error getting inventory assignments:", error);
      return [];
    }
  }
  async getTestRequest(id: number) { 
    try {
      const stmt = sqlite.prepare(`
        SELECT tr.*, u.username as requested_by_name 
        FROM test_requests tr
        JOIN users u ON tr.requested_by = u.id
        WHERE tr.id = ?
      `);
      
      const row = stmt.get(id);
      if (!row) return undefined;
      
      return {
        id: row.id,
        name: row.name,
        code: row.code,
        status: row.status,
        notes: row.notes,
        created_by: row.created_by,
        created_at: new Date(row.created_at),
        batch_number: row.batch_number,
        product_id: row.product_id,
        request_date: row.request_date,
        requested_by: row.requested_by,
        requested_by_name: row.requested_by_name,
        test_type: row.test_type,
        completion_date: row.completion_date,
        priority: row.priority
      };
    } catch (err) {
      console.error('Error getting test request:', err);
      return undefined;
    }
  }
  
  async createTestRequest(testRequest: any) { 
    try {
      const stmt = sqlite.prepare(`
        INSERT INTO test_requests (
          name, code, status, notes, created_by, created_at, 
          batch_number, product_id, request_date, requested_by, 
          test_type, completion_date, priority
        ) VALUES (?, ?, ?, ?, ?, datetime('now'), ?, ?, ?, ?, ?, ?, ?)
      `);
      
      // Generate a unique code if one is not provided
      if (!testRequest.code) {
        const date = new Date().toISOString().split('T')[0].replace(/-/g, '');
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        testRequest.code = `TR${date}${random}`;
      }
      
      const info = stmt.run(
        testRequest.name,
        testRequest.code,
        testRequest.status || 'pending',
        testRequest.notes,
        testRequest.created_by,
        testRequest.batch_number,
        testRequest.product_id,
        testRequest.request_date || new Date().toISOString().split('T')[0],
        testRequest.requested_by,
        testRequest.test_type,
        testRequest.completion_date,
        testRequest.priority || 'normal'
      );
      
      return this.getTestRequest(info.lastInsertRowid as number);
    } catch (err) {
      console.error('Error creating test request:', err);
      throw err;
    }
  }
  
  async updateTestRequest(id: number, updates: any) { 
    try {
      // Build dynamic SET clause based on provided updates
      const setColumns = [];
      const params = [];
      
      if (updates.name !== undefined) {
        setColumns.push('name = ?');
        params.push(updates.name);
      }
      if (updates.code !== undefined) {
        setColumns.push('code = ?');
        params.push(updates.code);
      }
      if (updates.status !== undefined) {
        setColumns.push('status = ?');
        params.push(updates.status);
      }
      if (updates.notes !== undefined) {
        setColumns.push('notes = ?');
        params.push(updates.notes);
      }
      if (updates.batch_number !== undefined) {
        setColumns.push('batch_number = ?');
        params.push(updates.batch_number);
      }
      if (updates.product_id !== undefined) {
        setColumns.push('product_id = ?');
        params.push(updates.product_id);
      }
      if (updates.request_date !== undefined) {
        setColumns.push('request_date = ?');
        params.push(updates.request_date);
      }
      if (updates.requested_by !== undefined) {
        setColumns.push('requested_by = ?');
        params.push(updates.requested_by);
      }
      if (updates.test_type !== undefined) {
        setColumns.push('test_type = ?');
        params.push(updates.test_type);
      }
      if (updates.completion_date !== undefined) {
        setColumns.push('completion_date = ?');
        params.push(updates.completion_date);
      }
      if (updates.priority !== undefined) {
        setColumns.push('priority = ?');
        params.push(updates.priority);
      }
      
      if (setColumns.length === 0) {
        return this.getTestRequest(id);
      }
      
      // Add id as the last parameter
      params.push(id);
      
      const stmt = sqlite.prepare(`
        UPDATE test_requests
        SET ${setColumns.join(', ')}
        WHERE id = ?
      `);
      
      stmt.run(...params);
      
      return this.getTestRequest(id);
    } catch (err) {
      console.error('Error updating test request:', err);
      return undefined;
    }
  }
  
  async listTestRequests() { 
    try {
      const stmt = sqlite.prepare(`
        SELECT tr.*, u.username as requested_by_name 
        FROM test_requests tr
        JOIN users u ON tr.requested_by = u.id
        ORDER BY tr.created_at DESC
      `);
      
      const rows = stmt.all();
      
      return rows.map(row => ({
        id: row.id,
        name: row.name,
        code: row.code,
        status: row.status,
        notes: row.notes,
        created_by: row.created_by,
        created_at: new Date(row.created_at),
        batch_number: row.batch_number,
        product_id: row.product_id,
        request_date: row.request_date,
        requested_by: row.requested_by,
        requested_by_name: row.requested_by_name,
        test_type: row.test_type,
        completion_date: row.completion_date,
        priority: row.priority
      }));
    } catch (err) {
      console.error('Error listing test requests:', err);
      return [];
    }
  }
  async getActiveTestRequests() { 
    try {
      const stmt = sqlite.prepare(`
        SELECT tr.*, u.username as requested_by_name 
        FROM test_requests tr
        JOIN users u ON tr.requested_by = u.id
        WHERE tr.status IN ('pending', 'in_progress')
        ORDER BY tr.request_date DESC
      `);
      
      const rows = stmt.all();
      
      return rows.map(row => ({
        id: row.id,
        name: row.name,
        code: row.code,
        status: row.status,
        notes: row.notes,
        created_by: row.created_by,
        created_at: new Date(row.created_at),
        batch_number: row.batch_number,
        product_id: row.product_id,
        request_date: row.request_date,
        requested_by: row.requested_by,
        requested_by_name: row.requested_by_name,
        test_type: row.test_type,
        completion_date: row.completion_date,
        priority: row.priority
      }));
    } catch (err) {
      console.error('Error getting active test requests:', err);
      return [];
    }
  }
  async getTestAssignment(id: number) { 
    try {
      const stmt = sqlite.prepare(`
        SELECT * FROM test_assignments WHERE id = ?
      `);
      
      const row = stmt.get(id);
      if (!row) return undefined;
      
      return {
        id: row.id,
        testRequestId: row.test_request_id,
        testMethodId: row.test_method_id,
        assignedTo: row.assigned_to,
        assignmentDate: row.assignment_date,
        dueDate: row.due_date,
        status: row.status,
        priority: row.priority
      };
    } catch (err) {
      console.error('Error getting test assignment:', err);
      return undefined;
    }
  }
  
  async createTestAssignment(assignment: any) { 
    try {
      const stmt = sqlite.prepare(`
        INSERT INTO test_assignments (
          test_request_id, test_method_id, assigned_to, 
          assignment_date, due_date, status, priority
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      
      const now = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      
      const info = stmt.run(
        assignment.testRequestId,
        assignment.testMethodId,
        assignment.assignedTo,
        assignment.assignmentDate || now,
        assignment.dueDate,
        assignment.status || 'assigned',
        assignment.priority || 'medium'
      );
      
      return this.getTestAssignment(info.lastInsertRowid as number);
    } catch (err) {
      console.error('Error creating test assignment:', err);
      throw err;
    }
  }
  
  async updateTestAssignment(id: number, updates: any) { 
    try {
      // Build dynamic SET clause based on provided updates
      const setColumns = [];
      const params = [];
      
      if (updates.testRequestId !== undefined) {
        setColumns.push('test_request_id = ?');
        params.push(updates.testRequestId);
      }
      if (updates.testMethodId !== undefined) {
        setColumns.push('test_method_id = ?');
        params.push(updates.testMethodId);
      }
      if (updates.assignedTo !== undefined) {
        setColumns.push('assigned_to = ?');
        params.push(updates.assignedTo);
      }
      if (updates.assignmentDate !== undefined) {
        setColumns.push('assignment_date = ?');
        params.push(updates.assignmentDate);
      }
      if (updates.dueDate !== undefined) {
        setColumns.push('due_date = ?');
        params.push(updates.dueDate);
      }
      if (updates.status !== undefined) {
        setColumns.push('status = ?');
        params.push(updates.status);
      }
      if (updates.priority !== undefined) {
        setColumns.push('priority = ?');
        params.push(updates.priority);
      }
      
      if (setColumns.length === 0) {
        return this.getTestAssignment(id);
      }
      
      // Add id as the last parameter
      params.push(id);
      
      const stmt = sqlite.prepare(`
        UPDATE test_assignments
        SET ${setColumns.join(', ')}
        WHERE id = ?
      `);
      
      stmt.run(...params);
      
      return this.getTestAssignment(id);
    } catch (err) {
      console.error('Error updating test assignment:', err);
      return undefined;
    }
  }
  async getAssignmentsByUser(userId: number) { 
    try {
      const stmt = sqlite.prepare(`
        SELECT * FROM test_assignments WHERE assigned_to = ?
        ORDER BY assignment_date DESC
      `);
      
      const rows = stmt.all(userId);
      
      return rows.map(row => ({
        id: row.id,
        testRequestId: row.test_request_id,
        testMethodId: row.test_method_id,
        assignedTo: row.assigned_to,
        assignmentDate: row.assignment_date,
        dueDate: row.due_date,
        status: row.status,
        priority: row.priority
      }));
    } catch (err) {
      console.error('Error getting assignments by user:', err);
      return [];
    }
  }
  
  async getTodayAssignments(userId: number) { 
    try {
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      
      const stmt = sqlite.prepare(`
        SELECT * FROM test_assignments 
        WHERE assigned_to = ? AND assignment_date = ?
        ORDER BY priority DESC
      `);
      
      const rows = stmt.all(userId, today);
      
      return rows.map(row => ({
        id: row.id,
        testRequestId: row.test_request_id,
        testMethodId: row.test_method_id,
        assignedTo: row.assigned_to,
        assignmentDate: row.assignment_date,
        dueDate: row.due_date,
        status: row.status,
        priority: row.priority
      }));
    } catch (err) {
      console.error('Error getting today assignments:', err);
      return [];
    }
  }
  async listTestAssignments() { 
    try {
      const stmt = sqlite.prepare(`
        SELECT * FROM test_assignments
        ORDER BY assignment_date DESC
      `);
      
      const rows = stmt.all();
      
      return rows.map(row => ({
        id: row.id,
        testRequestId: row.test_request_id,
        testMethodId: row.test_method_id,
        assignedTo: row.assigned_to,
        assignmentDate: row.assignment_date,
        dueDate: row.due_date,
        status: row.status,
        priority: row.priority
      }));
    } catch (err) {
      console.error('Error listing test assignments:', err);
      return [];
    }
  }
  
  async getTestResult(id: number) { 
    try {
      const stmt = sqlite.prepare(`
        SELECT * FROM test_results WHERE id = ?
      `);
      
      const row = stmt.get(id);
      if (!row) return undefined;
      
      return {
        id: row.id,
        testAssignmentId: row.test_assignment_id,
        resultValue: row.result_value,
        unit: row.unit,
        observations: row.observations,
        meetsCriteria: row.meets_criteria,
        completedAt: row.completed_at ? new Date(row.completed_at) : null,
        completedBy: row.completed_by,
        verifiedBy: row.verified_by,
        verifiedAt: row.verified_at ? new Date(row.verified_at) : null
      };
    } catch (err) {
      console.error('Error getting test result:', err);
      return undefined;
    }
  }
  
  async createTestResult(result: InsertTestResult) { 
    try {
      const stmt = sqlite.prepare(`
        INSERT INTO test_results (
          test_assignment_id, result_value, unit, observations, 
          meets_criteria, completed_at, completed_by, verified_by, verified_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      const info = stmt.run(
        result.testAssignmentId,
        result.resultValue,
        result.unit,
        result.observations,
        result.meetsCriteria,
        result.completedAt ? new Date(result.completedAt).toISOString() : null,
        result.completedBy,
        result.verifiedBy,
        result.verifiedAt ? new Date(result.verifiedAt).toISOString() : null
      );
      
      return this.getTestResult(info.lastInsertRowid as number);
    } catch (err) {
      console.error('Error creating test result:', err);
      throw err;
    }
  }
  
  async updateTestResult(id: number, updates: Partial<TestResult>) { 
    try {
      // Build dynamic SET clause based on provided updates
      const setColumns = [];
      const params = [];
      
      if (updates.testAssignmentId !== undefined) {
        setColumns.push('test_assignment_id = ?');
        params.push(updates.testAssignmentId);
      }
      if (updates.resultValue !== undefined) {
        setColumns.push('result_value = ?');
        params.push(updates.resultValue);
      }
      if (updates.unit !== undefined) {
        setColumns.push('unit = ?');
        params.push(updates.unit);
      }
      if (updates.observations !== undefined) {
        setColumns.push('observations = ?');
        params.push(updates.observations);
      }
      if (updates.meetsCriteria !== undefined) {
        setColumns.push('meets_criteria = ?');
        params.push(updates.meetsCriteria);
      }
      if (updates.completedAt !== undefined) {
        setColumns.push('completed_at = ?');
        params.push(updates.completedAt ? new Date(updates.completedAt).toISOString() : null);
      }
      if (updates.completedBy !== undefined) {
        setColumns.push('completed_by = ?');
        params.push(updates.completedBy);
      }
      if (updates.verifiedBy !== undefined) {
        setColumns.push('verified_by = ?');
        params.push(updates.verifiedBy);
      }
      if (updates.verifiedAt !== undefined) {
        setColumns.push('verified_at = ?');
        params.push(updates.verifiedAt ? new Date(updates.verifiedAt).toISOString() : null);
      }
      
      if (setColumns.length === 0) {
        return this.getTestResult(id);
      }
      
      // Add id as the last parameter
      params.push(id);
      
      const stmt = sqlite.prepare(`
        UPDATE test_results
        SET ${setColumns.join(', ')}
        WHERE id = ?
      `);
      
      stmt.run(...params);
      
      return this.getTestResult(id);
    } catch (err) {
      console.error('Error updating test result:', err);
      return undefined;
    }
  }
  
  async getResultsByAssignment(assignmentId: number) { 
    try {
      const stmt = sqlite.prepare(`
        SELECT * FROM test_results WHERE test_assignment_id = ?
        ORDER BY completed_at DESC
      `);
      
      const rows = stmt.all(assignmentId);
      
      return rows.map(row => ({
        id: row.id,
        testAssignmentId: row.test_assignment_id,
        resultValue: row.result_value,
        unit: row.unit,
        observations: row.observations,
        meetsCriteria: row.meets_criteria,
        completedAt: row.completed_at ? new Date(row.completed_at) : null,
        completedBy: row.completed_by,
        verifiedBy: row.verified_by,
        verifiedAt: row.verified_at ? new Date(row.verified_at) : null
      }));
    } catch (err) {
      console.error('Error getting results by assignment:', err);
      return [];
    }
  }
  
  async listTestResults() { 
    try {
      const stmt = sqlite.prepare(`
        SELECT * FROM test_results
        ORDER BY completed_at DESC
      `);
      
      const rows = stmt.all();
      
      return rows.map(row => ({
        id: row.id,
        testAssignmentId: row.test_assignment_id,
        resultValue: row.result_value,
        unit: row.unit,
        observations: row.observations,
        meetsCriteria: row.meets_criteria,
        completedAt: row.completed_at ? new Date(row.completed_at) : null,
        completedBy: row.completed_by,
        verifiedBy: row.verified_by,
        verifiedAt: row.verified_at ? new Date(row.verified_at) : null
      }));
    } catch (err) {
      console.error('Error listing test results:', err);
      return [];
    }
  }

  // Stability Studies
  async getStabilityStudy() { return undefined; }
  async getStabilityStudiesByBatch() { return []; }
  async createStabilityStudy() { return { id: 0 } as any; }
  async updateStabilityStudy() { return undefined; }
  async listStabilityStudies() { return []; }
  
  // Stability Timepoints
  async getStabilityTimepoint() { return undefined; }
  async getTimepointsByStudy() { return []; }
  async createStabilityTimepoint() { return { id: 0 } as any; }
  async updateStabilityTimepoint() { return undefined; }
  async getUpcomingTimepoints() { return []; }

  // Pharmaceutical Materials
  async getPharmaceuticalMaterial(id: number) {
    try {
      const stmt = sqlite.prepare(`
        SELECT * FROM pharmaceutical_materials WHERE id = ?
      `);
      const result = stmt.get(id);
      if (!result) return undefined;
      
      return {
        id: result.id,
        code: result.code,
        name: result.name,
        description: result.description,
        casNumber: result.cas_number,
        molecularFormula: result.molecular_formula,
        molecularWeight: result.molecular_weight,
        manufacturer: result.manufacturer,
        supplier: result.supplier,
        batchNumber: result.batch_number,
        quantity: result.quantity,
        unit: result.unit,
        receivedDate: result.received_date,
        expiryDate: result.expiry_date,
        storageCondition: result.storage_condition,
        location: result.location,
        materialType: result.material_type,
        origin: result.origin,
        status: result.status,
        testingStandard: result.testing_standard,
        notes: result.notes,
        createdAt: new Date(result.created_at),
        updatedAt: result.updated_at ? new Date(result.updated_at) : null
      };
    } catch (err) {
      console.error('Error getting pharmaceutical material:', err);
      return undefined;
    }
  }

  async getPharmaceuticalMaterialByCode(code: string) {
    try {
      const stmt = sqlite.prepare(`
        SELECT * FROM pharmaceutical_materials WHERE code = ?
      `);
      const result = stmt.get(code);
      if (!result) return undefined;
      
      return {
        id: result.id,
        code: result.code,
        name: result.name,
        description: result.description,
        casNumber: result.cas_number,
        molecularFormula: result.molecular_formula,
        molecularWeight: result.molecular_weight,
        manufacturer: result.manufacturer,
        supplier: result.supplier,
        batchNumber: result.batch_number,
        quantity: result.quantity,
        unit: result.unit,
        receivedDate: result.received_date,
        expiryDate: result.expiry_date,
        storageCondition: result.storage_condition,
        location: result.location,
        materialType: result.material_type,
        origin: result.origin,
        status: result.status,
        testingStandard: result.testing_standard,
        notes: result.notes,
        createdAt: new Date(result.created_at),
        updatedAt: result.updated_at ? new Date(result.updated_at) : null
      };
    } catch (err) {
      console.error('Error getting pharmaceutical material by code:', err);
      return undefined;
    }
  }

  async createPharmaceuticalMaterial(material: InsertPharmaceuticalMaterial) {
    try {
      const stmt = sqlite.prepare(`
        INSERT INTO pharmaceutical_materials (
          code, name, description, cas_number, molecular_formula, molecular_weight,
          manufacturer, supplier, batch_number, quantity, unit, received_date,
          expiry_date, storage_condition, location, material_type, origin, status,
          testing_standard, notes, created_at
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now')
        )
      `);
      
      const info = stmt.run(
        material.code,
        material.name,
        material.description,
        material.casNumber,
        material.molecularFormula,
        material.molecularWeight,
        material.manufacturer,
        material.supplier,
        material.batchNumber,
        material.quantity,
        material.unit,
        material.receivedDate,
        material.expiryDate,
        material.storageCondition,
        material.location,
        material.materialType,
        material.origin,
        material.status,
        material.testingStandard,
        material.notes
      );
      
      return this.getPharmaceuticalMaterial(info.lastInsertRowid as number);
    } catch (err) {
      console.error('Error creating pharmaceutical material:', err);
      throw err;
    }
  }

  async updatePharmaceuticalMaterial(id: number, updates: Partial<PharmaceuticalMaterial>) {
    try {
      // Build dynamic SET clause based on provided updates
      const setColumns = [];
      const params = [];
      
      if (updates.code !== undefined) {
        setColumns.push('code = ?');
        params.push(updates.code);
      }
      if (updates.name !== undefined) {
        setColumns.push('name = ?');
        params.push(updates.name);
      }
      if (updates.description !== undefined) {
        setColumns.push('description = ?');
        params.push(updates.description);
      }
      if (updates.casNumber !== undefined) {
        setColumns.push('cas_number = ?');
        params.push(updates.casNumber);
      }
      if (updates.molecularFormula !== undefined) {
        setColumns.push('molecular_formula = ?');
        params.push(updates.molecularFormula);
      }
      if (updates.molecularWeight !== undefined) {
        setColumns.push('molecular_weight = ?');
        params.push(updates.molecularWeight);
      }
      if (updates.manufacturer !== undefined) {
        setColumns.push('manufacturer = ?');
        params.push(updates.manufacturer);
      }
      if (updates.supplier !== undefined) {
        setColumns.push('supplier = ?');
        params.push(updates.supplier);
      }
      if (updates.batchNumber !== undefined) {
        setColumns.push('batch_number = ?');
        params.push(updates.batchNumber);
      }
      if (updates.quantity !== undefined) {
        setColumns.push('quantity = ?');
        params.push(updates.quantity);
      }
      if (updates.unit !== undefined) {
        setColumns.push('unit = ?');
        params.push(updates.unit);
      }
      if (updates.receivedDate !== undefined) {
        setColumns.push('received_date = ?');
        params.push(updates.receivedDate);
      }
      if (updates.expiryDate !== undefined) {
        setColumns.push('expiry_date = ?');
        params.push(updates.expiryDate);
      }
      if (updates.storageCondition !== undefined) {
        setColumns.push('storage_condition = ?');
        params.push(updates.storageCondition);
      }
      if (updates.location !== undefined) {
        setColumns.push('location = ?');
        params.push(updates.location);
      }
      if (updates.materialType !== undefined) {
        setColumns.push('material_type = ?');
        params.push(updates.materialType);
      }
      if (updates.origin !== undefined) {
        setColumns.push('origin = ?');
        params.push(updates.origin);
      }
      if (updates.status !== undefined) {
        setColumns.push('status = ?');
        params.push(updates.status);
      }
      if (updates.testingStandard !== undefined) {
        setColumns.push('testing_standard = ?');
        params.push(updates.testingStandard);
      }
      if (updates.notes !== undefined) {
        setColumns.push('notes = ?');
        params.push(updates.notes);
      }
      
      // Always update the updated_at timestamp
      setColumns.push('updated_at = datetime("now")');
      
      if (setColumns.length === 0) {
        return this.getPharmaceuticalMaterial(id);
      }
      
      // Add id as the last parameter
      params.push(id);
      
      const stmt = sqlite.prepare(`
        UPDATE pharmaceutical_materials
        SET ${setColumns.join(', ')}
        WHERE id = ?
      `);
      
      stmt.run(...params);
      
      return this.getPharmaceuticalMaterial(id);
    } catch (err) {
      console.error('Error updating pharmaceutical material:', err);
      return undefined;
    }
  }

  async listPharmaceuticalMaterials() {
    try {
      const stmt = sqlite.prepare(`
        SELECT * FROM pharmaceutical_materials
        ORDER BY name
      `);
      
      const rows = stmt.all();
      
      return rows.map(row => ({
        id: row.id,
        code: row.code,
        name: row.name,
        description: row.description,
        casNumber: row.cas_number,
        molecularFormula: row.molecular_formula,
        molecularWeight: row.molecular_weight,
        manufacturer: row.manufacturer,
        supplier: row.supplier,
        batchNumber: row.batch_number,
        quantity: row.quantity,
        unit: row.unit,
        receivedDate: row.received_date,
        expiryDate: row.expiry_date,
        storageCondition: row.storage_condition,
        location: row.location,
        materialType: row.material_type,
        origin: row.origin,
        status: row.status,
        testingStandard: row.testing_standard,
        notes: row.notes,
        createdAt: new Date(row.created_at),
        updatedAt: row.updated_at ? new Date(row.updated_at) : null
      }));
    } catch (err) {
      console.error('Error listing pharmaceutical materials:', err);
      return [];
    }
  }

  async getPharmaceuticalMaterialsByType(type: string) {
    try {
      const stmt = sqlite.prepare(`
        SELECT * FROM pharmaceutical_materials
        WHERE material_type = ?
        ORDER BY name
      `);
      
      const rows = stmt.all(type);
      
      return rows.map(row => ({
        id: row.id,
        code: row.code,
        name: row.name,
        description: row.description,
        casNumber: row.cas_number,
        molecularFormula: row.molecular_formula,
        molecularWeight: row.molecular_weight,
        manufacturer: row.manufacturer,
        supplier: row.supplier,
        batchNumber: row.batch_number,
        quantity: row.quantity,
        unit: row.unit,
        receivedDate: row.received_date,
        expiryDate: row.expiry_date,
        storageCondition: row.storage_condition,
        location: row.location,
        materialType: row.material_type,
        origin: row.origin,
        status: row.status,
        testingStandard: row.testing_standard,
        notes: row.notes,
        createdAt: new Date(row.created_at),
        updatedAt: row.updated_at ? new Date(row.updated_at) : null
      }));
    } catch (err) {
      console.error('Error getting pharmaceutical materials by type:', err);
      return [];
    }
  }

  // Inventory Assignment Methods
  async getInventoryAssignments(): Promise<any[]> {
    try {
      // Get all assignments
      const stmt = sqlite.prepare(`
        SELECT 
          ia.id, 
          ia.user_id as userId, 
          u.username, 
          u.full_name as fullName, 
          u.role, 
          ia.sections, 
          ia.assigned_by as assignedBy, 
          ia.created_at as createdAt
        FROM inventory_assignments ia
        LEFT JOIN users u ON ia.user_id = u.id
      `);
      
      const results = stmt.all();
      return (results as any[]).map(row => ({
        id: row.id,
        userId: row.userId,
        username: row.username,
        fullName: row.fullName,
        role: row.role,
        sections: JSON.parse(row.sections),
        assignedBy: row.assignedBy,
        createdAt: row.createdAt
      }));
    } catch (err) {
      console.error('Error getting inventory assignments:', err);
      return [];
    }
  }

  async getInventoryAssignmentsByUser(userId: number): Promise<any> {
    try {
      // Get assignments for specific user
      const stmt = sqlite.prepare(`
        SELECT 
          ia.id, 
          ia.user_id as userId, 
          u.username, 
          u.full_name as fullName, 
          u.role, 
          ia.sections, 
          ia.assigned_by as assignedBy, 
          ia.created_at as createdAt
        FROM inventory_assignments ia
        LEFT JOIN users u ON ia.user_id = u.id
        WHERE ia.user_id = ?
      `);
      
      const result = stmt.get(userId);
      if (!result) return null;
      
      return {
        id: result.id,
        userId: result.userId,
        username: result.username,
        fullName: result.fullName,
        role: result.role,
        sections: JSON.parse(result.sections),
        assignedBy: result.assignedBy,
        createdAt: result.createdAt
      };
    } catch (err) {
      console.error('Error getting inventory assignments for user:', err);
      return null;
    }
  }

  async getInventoryAssignmentsBySection(sectionType: string): Promise<any[]> {
    try {
      // Get all assignments and filter by section
      const stmt = sqlite.prepare(`
        SELECT 
          ia.id, 
          ia.user_id as userId, 
          u.username, 
          u.full_name as fullName, 
          u.role, 
          ia.sections, 
          ia.assigned_by as assignedBy, 
          ia.created_at as createdAt
        FROM inventory_assignments ia
        LEFT JOIN users u ON ia.user_id = u.id
      `);
      
      const results = stmt.all();
      return (results as any[])
        .map(row => ({
          id: row.id,
          userId: row.userId,
          username: row.username,
          fullName: row.fullName,
          role: row.role,
          sections: JSON.parse(row.sections),
          assignedBy: row.assignedBy,
          createdAt: row.createdAt
        }))
        .filter(assignment => assignment.sections.includes(sectionType));
    } catch (err) {
      console.error('Error getting inventory assignments by section:', err);
      return [];
    }
  }

  async updateInventoryAssignments(userId: number, sections: string[], assignedBy: number): Promise<any> {
    try {
      // First try to get the existing assignment
      const getStmt = sqlite.prepare(`
        SELECT id, sections FROM inventory_assignments WHERE user_id = ?
      `);
      
      const existingAssignment = getStmt.get(userId);
      const now = new Date().toISOString();
      
      if (existingAssignment) {
        // Update existing assignment
        const updateStmt = sqlite.prepare(`
          UPDATE inventory_assignments 
          SET sections = ?, assigned_by = ?, updated_at = ? 
          WHERE user_id = ?
        `);
        
        updateStmt.run(JSON.stringify(sections), assignedBy, now, userId);
        
        return {
          userId,
          sections,
          updated: true,
          created: false
        };
      } else {
        // Create new assignment
        const insertStmt = sqlite.prepare(`
          INSERT INTO inventory_assignments 
          (user_id, sections, assigned_by, created_at) 
          VALUES (?, ?, ?, ?)
        `);
        
        insertStmt.run(userId, JSON.stringify(sections), assignedBy, now);
        
        return {
          userId,
          sections,
          updated: false,
          created: true
        };
      }
    } catch (err) {
      console.error('Error updating inventory assignments:', err);
      throw err;
    }
  }

  async deleteInventoryAssignments(userId: number): Promise<void> {
    try {
      const stmt = sqlite.prepare(`
        DELETE FROM inventory_assignments WHERE user_id = ?
      `);
      
      stmt.run(userId);
    } catch (err) {
      console.error('Error deleting inventory assignments:', err);
      throw err;
    }
  }

  async checkInventoryPermission(userId: number, sectionType: string): Promise<boolean> {
    try {
      const stmt = sqlite.prepare(`
        SELECT sections FROM inventory_assignments WHERE user_id = ?
      `);
      
      const result = stmt.get(userId);
      
      if (!result) return false;
      
      const sections = JSON.parse(result.sections);
      return sections.includes(sectionType);
    } catch (err) {
      console.error('Error checking inventory permission:', err);
      return false;
    }
  }

  /**
   * Liên kết một standard với một formulation
   * @param standardId ID của standard
   * @param formulationId ID của formulation
   * @returns true nếu thành công, false nếu thất bại
   */
  async linkStandardToFormulation(standardId: number, formulationId: number): Promise<boolean> {
    try {
      // Kiểm tra xem bảng có tồn tại không
      const tableExistsQuery = sqlite.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='standard_formulations'"
      );
      const tableExists = tableExistsQuery.get();

      // Nếu bảng không tồn tại, tạo mới
      if (!tableExists) {
        const createTableStmt = sqlite.prepare(
          `CREATE TABLE standard_formulations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            standard_id INTEGER NOT NULL,
            formulation_id INTEGER NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(standard_id, formulation_id)
          )`
        );
        createTableStmt.run();
      }

      // Thêm liên kết mới
      const stmt = sqlite.prepare(
        `INSERT OR REPLACE INTO standard_formulations (standard_id, formulation_id)
         VALUES (?, ?)`
      );
      
      const result = stmt.run(standardId, formulationId);
      return result.changes > 0;
    } catch (error) {
      console.error("Error linking standard to formulation:", error);
      return false;
    }
  }
  
  // Bottle Tracking Methods
  async createBottleUsage(usage: { bottleId: number; testRequestId: number; userId: number; quantity: number; unit: string }): Promise<any> {
    try {
      // Get the bottle information to determine the bottle type
      let bottleType = 'unknown';
      
      // Try to find a chemical bottle
      try {
        const chemicalBottle = sqlite.prepare(`
          SELECT * FROM chemical_bottles WHERE id = ?
        `).get(usage.bottleId);
        
        if (chemicalBottle) {
          bottleType = 'chemical';
        }
      } catch (e) {
        // Table might not exist, continue checking
      }
      
      // Try to find a solution batch
      if (bottleType === 'unknown') {
        try {
          const solutionBatch = sqlite.prepare(`
            SELECT * FROM solution_batches WHERE id = ?
          `).get(usage.bottleId);
          
          if (solutionBatch) {
            bottleType = 'solution';
          }
        } catch (e) {
          // Table might not exist
        }
      }
      
      const now = new Date();
      const usageDate = now.toISOString();
      
      // Check if bottle_usage table exists, if not create it
      sqlite.prepare(`
        CREATE TABLE IF NOT EXISTS bottle_usage (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          bottle_id INTEGER NOT NULL,
          bottle_type TEXT NOT NULL,
          test_request_id INTEGER NOT NULL,
          usage_date TEXT NOT NULL,
          used_by INTEGER NOT NULL,
          quantity REAL,
          unit TEXT,
          purpose TEXT,
          notes TEXT,
          created_at TEXT NOT NULL
        )
      `).run();
      
      const insertStmt = sqlite.prepare(`
        INSERT INTO bottle_usage (
          bottle_id, bottle_type, test_request_id, usage_date, 
          used_by, quantity, unit, purpose, notes, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      const result = insertStmt.run(
        usage.bottleId, 
        bottleType,
        usage.testRequestId,
        usageDate,
        usage.userId,
        usage.quantity,
        usage.unit,
        null, // purpose
        null, // notes
        now.toISOString()
      );
      
      // Return the result in a format compatible with both old and new interfaces
      return {
        id: result.lastInsertRowid,
        bottleId: usage.bottleId,
        bottle_id: usage.bottleId,
        bottleType: bottleType,
        bottle_type: bottleType,
        testRequestId: usage.testRequestId,
        test_request_id: usage.testRequestId,
        userId: usage.userId,
        used_by: usage.userId,
        usedBy: usage.userId,
        quantity: usage.quantity,
        unit: usage.unit,
        usageDate: usageDate,
        usage_date: usageDate,
        usedAt: usageDate,
        created_at: now.toISOString()
      };
    } catch (err) {
      console.error('Error creating bottle usage:', err);
      throw err;
    }
  }
  
  async getBottleUsageHistory(bottleId: number): Promise<any[]> {
    try {
      // Check if bottle_usage table exists
      const tableExists = sqlite.prepare(`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name='bottle_usage'
      `).get();
      
      if (!tableExists) return [];
      
      const stmt = sqlite.prepare(`
        SELECT bu.*, u.username as user_name, tr.name as test_name, tr.code as test_code
        FROM bottle_usage bu
        LEFT JOIN users u ON bu.used_by = u.id
        LEFT JOIN test_requests tr ON bu.test_request_id = tr.id
        WHERE bu.bottle_id = ?
        ORDER BY bu.usage_date DESC
      `);
      
      const results = stmt.all(bottleId);
      return results || [];
    } catch (err) {
      console.error('Error getting bottle usage history:', err);
      return [];
    }
  }
  
  async getBottlesUsedInTestRequest(testRequestId: number): Promise<any[]> {
    try {
      // Check if bottle_usage table exists
      const tableExists = sqlite.prepare(`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name='bottle_usage'
      `).get();
      
      if (!tableExists) return [];
      
      const stmt = sqlite.prepare(`
        SELECT bu.*, u.username as used_by_name,
          CASE 
            WHEN bu.bottle_type = 'chemical' THEN (
              SELECT c.name || ' (Batch: ' || cb.batch_number || ')' 
              FROM chemical_bottles cb
              JOIN chemicals c ON cb.chemical_id = c.id
              WHERE cb.id = bu.bottle_id
            )
            WHEN bu.bottle_type = 'solution' THEN (
              SELECT s.name || ' (Batch: ' || sb.batch_number || ')' 
              FROM solution_batches sb
              JOIN solutions s ON sb.solution_id = s.id
              WHERE sb.id = bu.bottle_id
            )
            ELSE 'Unknown'
          END as bottle_name
        FROM bottle_usage bu
        LEFT JOIN users u ON bu.used_by = u.id
        WHERE bu.test_request_id = ?
        ORDER BY bu.usage_date DESC
      `);
      
      const results = stmt.all(testRequestId);
      return results || [];
    } catch (err) {
      console.error('Error getting bottles used in test request:', err);
      return [];
    }
  }
}