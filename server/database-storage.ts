import { 
  users, activityLogs, activeIngredients, productActiveIngredients,
  products, formulations, formulationIngredients,
  type User, type InsertUser,
  type ActivityLog, type InsertActivityLog, type ActiveIngredient, type InsertActiveIngredient,
  type ProductActiveIngredient, type InsertProductActiveIngredient,
  type Product, type Formulation, type FormulationIngredient
} from "@shared/schema";
import { IStorage } from "./storage";
// Comment out PostgreSQL imports to avoid connection errors
// import { db } from "./db";
// import { pool } from "./db";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { eq, desc } from "drizzle-orm";
import { sql } from "drizzle-orm/sql";

// Create PostgreSQL session store
const PostgresSessionStore = connectPg(session);

// Use the users table directly
const usersTable = sql.raw('users');

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    // Use a memory-based session store instead of PostgreSQL to avoid connection errors
    const MemoryStore = require('memorystore')(session);
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000 // prune expired entries every 24h
    });
  }

  // User Management
  async getUser(id: number): Promise<User | undefined> {
    try {
      console.log("Method not implemented in DatabaseStorage. Use SQLiteStorage instead.");
      return undefined;
    } catch (error) {
      console.error("Error in getUser:", error);
      throw error;
    }
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    try {
      // Use raw query with users table
      const result = await pool.query('SELECT *, (role = \'admin\') as isadmin FROM users WHERE username = $1', [username]);
      return result.rows[0];
    } catch (error) {
      console.error("Error in getUserByUsername:", error);
      return undefined;
    }
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    // Use the regular table for inserts
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    
    // Add isadmin field
    return {
      ...user,
      isadmin: user.role === 'admin'
    };
  }

  async updateUser(id: number, updates: Partial<User>): Promise<User | undefined> {
    // Handle isadmin separately if it's in the updates
    const { isadmin, ...regularUpdates } = updates as any;
    
    // Always update the regular users table
    const [user] = await db.update(users)
      .set(regularUpdates)
      .where(eq(users.id, id))
      .returning();
    
    // If isadmin was included and we have the user, update role accordingly
    if (isadmin !== undefined && user) {
      const roleUpdate = isadmin ? 'admin' : 'user';
      await db.update(users)
        .set({ role: roleUpdate })
        .where(eq(users.id, id));
    }
    
    // Get the updated user with the isadmin field
    if (user) {
      const updatedUser = await this.getUser(id);
      return updatedUser;
    }
    
    return undefined;
  }

  async listUsers(): Promise<User[]> {
    try {
      const result = await pool.query('SELECT *, (role = \'admin\') as isadmin FROM users');
      return result.rows;
    } catch (error) {
      console.error("Error listing users:", error);
      // Fallback to original table with added isadmin property
      const usersList = await db.select().from(users);
      return usersList.map(user => ({
        ...user,
        isadmin: user.role === 'admin'
      }));
    }
  }

  async getUsersByTeam(team: string): Promise<User[]> {
    try {
      const result = await pool.query('SELECT *, (role = \'admin\') as isadmin FROM users WHERE team = $1', [team]);
      return result.rows;
    } catch (error) {
      console.error("Error getting users by team:", error);
      // Fallback to original table
      const teamUsers = await db.select().from(users).where(eq(users.team, team));
      return teamUsers.map(user => ({
        ...user,
        isadmin: user.role === 'admin'
      }));
    }
  }
  
  async getUsersByPosition(position: string): Promise<User[]> {
    try {
      const result = await pool.query('SELECT *, (role = \'admin\') as isadmin FROM users WHERE position = $1', [position]);
      return result.rows;
    } catch (error) {
      console.error("Error getting users by position:", error);
      // Fallback to original table
      const positionUsers = await db.select().from(users).where(eq(users.position, position));
      return positionUsers.map(user => ({
        ...user,
        isadmin: user.role === 'admin'
      }));
    }
  }
  
  // For backward compatibility
  async getUsersByRole(role: string): Promise<User[]> {
    try {
      // Map old roles to new structure
      if (role === 'admin') {
        const result = await pool.query('SELECT *, (role = \'admin\') as isadmin FROM users WHERE role = $1', ['admin']);
        return result.rows;
      }
      else if (role === 'manager') {
        const result = await pool.query('SELECT *, (role = \'admin\') as isadmin FROM users WHERE position = $1', ['manager']);
        return result.rows;
      }
      else if (role === 'analyst') {
        const result = await pool.query('SELECT *, (role = \'admin\') as isadmin FROM users WHERE team = $1', ['testing']);
        return result.rows;
      }
      else {
        // Default for "user" role or any other
        const result = await pool.query('SELECT *, (role = \'admin\') as isadmin FROM users WHERE role = $1', ['user']);
        return result.rows;
      }
    } catch (error) {
      console.error("Error getting users by role:", error);
      // Fallback to original implementation
      if (role === 'admin') {
        const adminUsers = await db.select().from(users).where(eq(users.role, 'admin'));
        return adminUsers.map(user => ({
          ...user,
          isadmin: true
        }));
      }
      else if (role === 'manager') {
        const managerUsers = await db.select().from(users).where(eq(users.position, 'manager'));
        return managerUsers.map(user => ({
          ...user,
          isadmin: user.role === 'admin'
        }));
      }
      else if (role === 'analyst') {
        const analystUsers = await db.select().from(users).where(eq(users.team, 'testing'));
        return analystUsers.map(user => ({
          ...user,
          isadmin: user.role === 'admin'
        }));
      }
      else {
        // Default for "user" role or any other
        const regularUsers = await db.select().from(users).where(eq(users.role, 'user'));
        return regularUsers.map(user => ({
          ...user,
          isadmin: false
        }));
      }
    }
  }

  // Activity Logs
  async createActivityLog(log: InsertActivityLog): Promise<ActivityLog> {
    const [activityLog] = await db
      .insert(activityLogs)
      .values(log)
      .returning();
    return activityLog;
  }

  async getActivityLogs(userId: number, limit: number = 10): Promise<ActivityLog[]> {
    return await db
      .select()
      .from(activityLogs)
      .where(eq(activityLogs.userId, userId))
      .orderBy(desc(activityLogs.createdAt))
      .limit(limit);
  }

  // Product Management
  async getProduct(id: number): Promise<Product | undefined> {
    try {
      const [product] = await db.select().from(products).where(eq(products.id, id));
      return product;
    } catch (error) {
      console.error("Error in getProduct:", error);
      return undefined;
    }
  }

  async getProductByCode(code: string): Promise<Product | undefined> {
    try {
      const [product] = await db.select().from(products).where(eq(products.code, code));
      return product;
    } catch (error) {
      console.error("Error in getProductByCode:", error);
      return undefined;
    }
  }
  
  async createProduct(productData: any): Promise<any> {
    try {
      console.log("ProductData in database-storage.ts:", JSON.stringify(productData, null, 2));
      const [product] = await db
        .insert(products)
        .values(productData)
        .returning();
      console.log("Created product:", JSON.stringify(product, null, 2));
      return product;
    } catch (error) {
      console.error("Error in createProduct:", error);
      throw error; // Ném lỗi để có thể xử lý ở tầng controller
    }
  }
  
  async updateProduct(id: number, updates: any): Promise<any> {
    try {
      const [updated] = await db
        .update(products)
        .set(updates)
        .where(eq(products.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error("Error in updateProduct:", error);
      return undefined;
    }
  }
  
  async listProducts(): Promise<any[]> {
    try {
      const productsList = await db.select().from(products);
      console.log("Products retrieved:", productsList);
      return productsList;
    } catch (error) {
      console.error("Error in listProducts:", error);
      return [];
    }
  }
  
  // Formulation Management
  async getFormulation(id: number): Promise<Formulation | undefined> {
    try {
      const [formulation] = await db.select().from(formulations).where(eq(formulations.id, id));
      return formulation;
    } catch (error) {
      console.error("Error in getFormulation:", error);
      return undefined;
    }
  }
  
  async getFormulationsByProduct(productId: number): Promise<Formulation[]> {
    try {
      return await db.select().from(formulations).where(eq(formulations.productId, productId));
    } catch (error) {
      console.error("Error in getFormulationsByProduct:", error);
      return [];
    }
  }
  
  async createFormulation(formulationData: any): Promise<any> {
    try {
      const [formulation] = await db
        .insert(formulations)
        .values(formulationData)
        .returning();
      return formulation;
    } catch (error) {
      console.error("Error in createFormulation:", error);
      return { id: 0 };
    }
  }
  
  async listFormulations(): Promise<any[]> {
    try {
      return await db.select().from(formulations);
    } catch (error) {
      console.error("Error in listFormulations:", error);
      return [];
    }
  }
  
  async getFormulationIngredients(formulationId: number): Promise<FormulationIngredient[]> {
    try {
      return await db.select().from(formulationIngredients)
        .where(eq(formulationIngredients.formulationId, formulationId));
    } catch (error) {
      console.error("Error in getFormulationIngredients:", error);
      return [];
    }
  }
  
  async addFormulationIngredient(ingredientData: any): Promise<FormulationIngredient> {
    try {
      const [ingredient] = await db
        .insert(formulationIngredients)
        .values(ingredientData)
        .returning();
      return ingredient;
    } catch (error) {
      console.error("Error in addFormulationIngredient:", error);
      // Return an empty FormulationIngredient object instead of undefined
      return {
        id: 0,
        formulationId: 0,
        type: '',
        itemId: 0,
        quantity: 0,
        unit: '',
        function: null
      };
    }
  }
  async getActiveIngredient(id: number): Promise<ActiveIngredient | undefined> {
    const [ingredient] = await db.select().from(activeIngredients).where(eq(activeIngredients.id, id));
    return ingredient;
  }
  
  async listActiveIngredients(): Promise<ActiveIngredient[]> {
    try {
      const results = await db.select().from(activeIngredients);
      console.log("Database active ingredients query result:", results);
      return results;
    } catch (error) {
      console.error("Error in listActiveIngredients:", error);
      return [];
    }
  }
  
  async createActiveIngredient(ingredient: InsertActiveIngredient): Promise<ActiveIngredient> {
    try {
      // Loại bỏ trường standardId nếu chưa có hoặc undefined
      const ingredientData = {...ingredient};
      if (!ingredientData.standardId) {
        delete ingredientData.standardId;
      }
      
      const [newIngredient] = await db
        .insert(activeIngredients)
        .values(ingredientData)
        .returning();
      return newIngredient;
    } catch (error) {
      console.error("Error in createActiveIngredient:", error);
      throw error;
    }
  }
  
  async getProductActiveIngredients(productId: number): Promise<ProductActiveIngredient[]> {
    try {
      const results = await db
        .select({
          pai: productActiveIngredients,
          ai: activeIngredients
        })
        .from(productActiveIngredients)
        .leftJoin(activeIngredients, eq(productActiveIngredients.activeIngredientId, activeIngredients.id))
        .where(eq(productActiveIngredients.productId, productId));
      
      return results.map(result => ({
        ...result.pai,
        activeIngredient: result.ai
      }));
    } catch (error) {
      console.error("Error fetching product active ingredients:", error);
      return [];
    }
  }
  
  async addProductActiveIngredient(ingredient: InsertProductActiveIngredient): Promise<ProductActiveIngredient> {
    const [newProductIngredient] = await db
      .insert(productActiveIngredients)
      .values(ingredient)
      .returning();
    return newProductIngredient;
  }
  
  async updateProductActiveIngredient(
    productId: number, 
    activeIngredientId: number, 
    updates: { quantity?: number, unit?: string }
  ): Promise<ProductActiveIngredient | undefined> {
    const [updated] = await db
      .update(productActiveIngredients)
      .set(updates)
      .where(
        eq(productActiveIngredients.productId, productId) && 
        eq(productActiveIngredients.activeIngredientId, activeIngredientId)
      )
      .returning();
    return updated;
  }
  
  async deleteProductActiveIngredient(productId: number, activeIngredientId: number): Promise<void> {
    await db
      .delete(productActiveIngredients)
      .where(
        eq(productActiveIngredients.productId, productId) && 
        eq(productActiveIngredients.activeIngredientId, activeIngredientId)
      );
  }
  async deleteProduct(id: number): Promise<void> {
    // First delete any product active ingredients
    await db.delete(productActiveIngredients).where(eq(productActiveIngredients.productId, id));
    
    // Then delete the product
    await db.delete(products).where(eq(products.id, id));
    return;
  }
  async getProductionBatch() { return undefined; }
  async getBatchesByFormulation() { return []; }
  async createProductionBatch() { return { id: 0 } as any; }
  async updateProductionBatch() { return undefined; }
  async listProductionBatches() { return []; }
  async getStandard() { return undefined; }
  async getStandardByCode() { return undefined; }
  async createStandard() { return { id: 0 } as any; }
  async updateStandard() { return undefined; }
  async listStandards() { return []; }
  async getStandardsByProduct() { return []; }
  async getTestMethod() { return undefined; }
  async getTestMethodsByStandard() { return []; }
  async createTestMethod() { return { id: 0 } as any; }
  async getInventoryItem() { return undefined; }
  async createInventoryItem() { return { id: 0 } as any; }
  async listInventoryItems() { return []; }
  async getChemical() { return undefined; }
  async getEquipment() { return undefined; }
  async getReferenceStandard() { return undefined; }
  async getTestRequest() { return undefined; }
  async createTestRequest() { return { id: 0 } as any; }
  async updateTestRequest() { return undefined; }
  async listTestRequests() { return []; }
  async getActiveTestRequests() { return []; }
  async getTestAssignment() { return undefined; }
  async createTestAssignment() { return { id: 0 } as any; }
  async updateTestAssignment() { return undefined; }
  async getAssignmentsByUser() { return []; }
  async getTodayAssignments() { return []; }
  async getTestResult() { return undefined; }
  async createTestResult() { return { id: 0 } as any; }
  async updateTestResult() { return undefined; }
  async getResultsByAssignment() { return []; }
  // Duplicate removed
}