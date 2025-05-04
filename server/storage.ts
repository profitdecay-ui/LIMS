import { 
  users, activityLogs, products, productCategories, formulations, formulationIngredients,
  standards, standardVersions, testMethods, testMethodMaterials, specificationItems,
  inventoryItems, chemicals, referenceStandards, equipment, inventoryUsage,
  testRequests, samples, testAssignments, testResults, testWorksheets, stabilityStudies, stabilityTimepoints,
  pharmaceuticalMaterials,
  type User, type InsertUser, type Product, type InsertProduct,
  type Standard, type InsertStandard, type InventoryItem, type InsertInventoryItem,
  type TestRequest, type InsertTestRequest, type TestAssignment, type InsertTestAssignment,
  type TestResult, type InsertTestResult, type Formulation, type TestMethod,
  type Chemical, type Equipment, type ReferenceStandard, type ActivityLog, type InsertActivityLog,
  type FormulationIngredient, type InsertFormulationIngredient, type ActiveIngredient, type InsertActiveIngredient,
  type ProductActiveIngredient, type InsertProductActiveIngredient, type ProductionBatch, type InsertProductionBatch,
  type StabilityStudy, type InsertStabilityStudy, type StabilityTimepoint, type InsertStabilityTimepoint,
  type PharmaceuticalMaterial, type InsertPharmaceuticalMaterial
} from "@shared/schema";
import session from "express-session";
import createMemoryStore from "memorystore";
// PostgreSQL implementation is commented out to avoid connection errors
// import { DatabaseStorage } from "./database-storage";

const MemoryStore = createMemoryStore(session);

// Interface defining all storage methods
export interface IStorage {
  // Session store
  sessionStore: session.Store;

  // User Management
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, user: Partial<User>): Promise<User | undefined>;
  listUsers(): Promise<User[]>;
  getUsersByRole(role: string): Promise<User[]>;
  getUsersByTeam(team: string): Promise<User[]>;
  getUsersByPosition(position: string): Promise<User[]>;
  
  // Activity Logs
  createActivityLog(log: InsertActivityLog): Promise<ActivityLog>;
  getActivityLogs(userId: number, limit?: number): Promise<ActivityLog[]>;
  
  // Stability Studies
  getStabilityStudy(id: number): Promise<StabilityStudy | undefined>;
  getStabilityStudiesByBatch(batchId: number): Promise<StabilityStudy[]>;
  createStabilityStudy(study: InsertStabilityStudy): Promise<StabilityStudy>;
  updateStabilityStudy(id: number, updates: Partial<StabilityStudy>): Promise<StabilityStudy | undefined>;
  listStabilityStudies(): Promise<StabilityStudy[]>;
  
  // Stability Timepoints
  getStabilityTimepoint(id: number): Promise<StabilityTimepoint | undefined>;
  getTimepointsByStudy(studyId: number): Promise<StabilityTimepoint[]>;
  createStabilityTimepoint(timepoint: InsertStabilityTimepoint): Promise<StabilityTimepoint>;
  updateStabilityTimepoint(id: number, updates: Partial<StabilityTimepoint>): Promise<StabilityTimepoint | undefined>;
  getUpcomingTimepoints(days: number): Promise<StabilityTimepoint[]>;
  
  // Products
  getProduct(id: number): Promise<Product | undefined>;
  getProductByCode(code: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, product: Partial<Product>): Promise<Product | undefined>;
  listProducts(): Promise<Product[]>;
  
  // Formulations
  getFormulation(id: number): Promise<Formulation | undefined>;
  getFormulationsByProduct(productId: number): Promise<Formulation[]>;
  createFormulation(formulation: Omit<Formulation, 'id' | 'createdAt'>): Promise<Formulation>;
  updateFormulation(id: number, formulation: Partial<Formulation>): Promise<Formulation | undefined>;
  listFormulations(): Promise<Formulation[]>;
  getFormulationIngredients(formulationId: number): Promise<FormulationIngredient[]>;
  addFormulationIngredient(ingredient: InsertFormulationIngredient): Promise<FormulationIngredient>;
  deleteFormulationIngredients(formulationId: number): Promise<void>;
  deleteFormulation(id: number): Promise<void>;
  
  // Active Ingredients
  getActiveIngredient(id: number): Promise<ActiveIngredient | undefined>; 
  listActiveIngredients(): Promise<ActiveIngredient[]>;
  createActiveIngredient(ingredient: InsertActiveIngredient): Promise<ActiveIngredient>;
  updateActiveIngredient(id: number, updates: Partial<ActiveIngredient>): Promise<ActiveIngredient | undefined>;
  getProductActiveIngredients(productId: number): Promise<ProductActiveIngredient[]>;
  addProductActiveIngredient(ingredient: InsertProductActiveIngredient): Promise<ProductActiveIngredient>;
  updateProductActiveIngredient(productId: number, activeIngredientId: number, updates: { quantity?: number, unit?: string }): Promise<ProductActiveIngredient | undefined>;
  deleteProductActiveIngredient(productId: number, activeIngredientId: number): Promise<void>;
  
  // Product Operations
  deleteProduct(id: number): Promise<void>;
  
  // Production Batches
  getProductionBatch(id: number): Promise<ProductionBatch | undefined>;
  getBatchesByFormulation(formulationId: number): Promise<ProductionBatch[]>;
  createProductionBatch(batch: InsertProductionBatch): Promise<ProductionBatch>;
  updateProductionBatch(id: number, batch: Partial<ProductionBatch>): Promise<ProductionBatch | undefined>;
  listProductionBatches(): Promise<ProductionBatch[]>;
  
  // Standards
  getStandard(id: number): Promise<Standard | undefined>;
  getStandardByCode(code: string): Promise<Standard | undefined>;
  createStandard(standard: InsertStandard): Promise<Standard>;
  updateStandard(id: number, standard: Partial<Standard>): Promise<Standard | undefined>;
  listStandards(): Promise<Standard[]>;
  getStandardsByProduct(productId: number): Promise<Standard[]>;
  
  // Test Methods
  getTestMethod(id: number): Promise<TestMethod | undefined>;
  getTestMethodsByStandard(standardId: number): Promise<TestMethod[]>;
  createTestMethod(method: Omit<TestMethod, 'id' | 'createdAt'>): Promise<TestMethod>;
  getTestMethodMaterials(testMethodId: number): Promise<typeof testMethodMaterials.$inferSelect[]>;
  
  // Inventory
  getInventoryItem(id: number): Promise<InventoryItem | undefined>;
  createInventoryItem(item: InsertInventoryItem): Promise<InventoryItem>;
  updateInventoryItem(id: number, updates: Partial<InventoryItem>): Promise<InventoryItem | undefined>;
  listInventoryItems(): Promise<InventoryItem[]>;
  getInventoryItemsByType(type: string): Promise<InventoryItem[]>;
  
  // Chemicals
  getChemical(id: number): Promise<Chemical | undefined>;
  getChemicalByInventoryId(inventoryItemId: number): Promise<Chemical | undefined>;
  getChemicalByCode(code: string): Promise<any>;
  createChemical(chemical: Omit<Chemical, 'id'>): Promise<Chemical>;
  updateChemical(id: number, updates: Partial<Chemical>): Promise<Chemical | undefined>;
  deleteChemical(id: number): Promise<boolean>;
  
  // Chemical Bottles
  getChemicalBottles(chemicalId: number): Promise<any[]>;
  getChemicalBottle(id: number): Promise<any>;
  createChemicalBottle(bottleData: any): Promise<any>;
  updateChemicalBottle(id: number, updates: any): Promise<any>;
  deleteChemicalBottle(id: number): Promise<boolean>;
  
  // Equipment
  getEquipment(id: number): Promise<Equipment | undefined>;
  getEquipmentByInventoryId(inventoryItemId: number): Promise<Equipment | undefined>;
  createEquipment(equipment: Omit<Equipment, 'id'>): Promise<Equipment>;
  updateEquipment(id: number, updates: Partial<Equipment>): Promise<Equipment | undefined>;
  
  // Reference Standards
  getReferenceStandard(id: number): Promise<ReferenceStandard | undefined>;
  getReferenceStandardByInventoryId(inventoryItemId: number): Promise<ReferenceStandard | undefined>;
  createReferenceStandard(standard: Omit<ReferenceStandard, 'id'>): Promise<ReferenceStandard>;
  updateReferenceStandard(id: number, updates: Partial<ReferenceStandard>): Promise<ReferenceStandard | undefined>;
  
  // Test Requests
  getTestRequest(id: number): Promise<TestRequest | undefined>;
  createTestRequest(request: InsertTestRequest): Promise<TestRequest>;
  updateTestRequest(id: number, request: Partial<TestRequest>): Promise<TestRequest | undefined>;
  listTestRequests(): Promise<TestRequest[]>;
  getActiveTestRequests(): Promise<TestRequest[]>;
  
  // Test Assignments
  getTestAssignment(id: number): Promise<TestAssignment | undefined>;
  createTestAssignment(assignment: InsertTestAssignment): Promise<TestAssignment>;
  updateTestAssignment(id: number, assignment: Partial<TestAssignment>): Promise<TestAssignment | undefined>;
  getAssignmentsByUser(userId: number): Promise<TestAssignment[]>;
  getTodayAssignments(userId: number): Promise<TestAssignment[]>;
  listTestAssignments(): Promise<TestAssignment[]>;
  
  // Test Results
  getTestResult(id: number): Promise<TestResult | undefined>;
  createTestResult(result: InsertTestResult): Promise<TestResult>;
  updateTestResult(id: number, result: Partial<TestResult>): Promise<TestResult | undefined>;
  getResultsByAssignment(assignmentId: number): Promise<TestResult[]>;
  listTestResults(): Promise<TestResult[]>;
  
  // Bottle Tracking
  createBottleUsage(usage: any): Promise<any>;
  getBottleUsageHistory(bottleId: number, bottleType: string): Promise<any[]>;
  getBottlesUsedInTestRequest(testRequestId: number): Promise<any[]>;
  
  // Stability Studies
  getStabilityStudy(id: number): Promise<StabilityStudy | undefined>;
  getStabilityStudiesByBatch(batchId: number): Promise<StabilityStudy[]>;
  createStabilityStudy(study: InsertStabilityStudy): Promise<StabilityStudy>;
  updateStabilityStudy(id: number, study: Partial<StabilityStudy>): Promise<StabilityStudy | undefined>;
  listStabilityStudies(): Promise<StabilityStudy[]>;
  
  // Stability Timepoints
  getStabilityTimepoint(id: number): Promise<StabilityTimepoint | undefined>;
  getTimepointsByStudy(studyId: number): Promise<StabilityTimepoint[]>;
  createStabilityTimepoint(timepoint: InsertStabilityTimepoint): Promise<StabilityTimepoint>;
  updateStabilityTimepoint(id: number, timepoint: Partial<StabilityTimepoint>): Promise<StabilityTimepoint | undefined>;
  getUpcomingTimepoints(days: number): Promise<StabilityTimepoint[]>;

  // Pharmaceutical Materials
  getPharmaceuticalMaterial(id: number): Promise<PharmaceuticalMaterial | undefined>;
  getPharmaceuticalMaterialByCode(code: string): Promise<PharmaceuticalMaterial | undefined>;
  createPharmaceuticalMaterial(material: InsertPharmaceuticalMaterial): Promise<PharmaceuticalMaterial>;
  updatePharmaceuticalMaterial(id: number, updates: Partial<PharmaceuticalMaterial>): Promise<PharmaceuticalMaterial | undefined>;
  listPharmaceuticalMaterials(): Promise<PharmaceuticalMaterial[]>;
  getPharmaceuticalMaterialsByType(type: string): Promise<PharmaceuticalMaterial[]>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private activityLogs: Map<number, ActivityLog>;
  private products: Map<number, Product>;
  private productCategories: Map<number, typeof productCategories.$inferSelect>;
  private formulations: Map<number, Formulation>;
  private formulationIngredients: Map<number, typeof formulationIngredients.$inferSelect>;
  private standards: Map<number, Standard>;
  private standardVersions: Map<number, typeof standardVersions.$inferSelect>;
  private testMethods: Map<number, TestMethod>;
  private testMethodMaterials: Map<number, typeof testMethodMaterials.$inferSelect>;
  private specificationItems: Map<number, typeof specificationItems.$inferSelect>;
  private inventoryItems: Map<number, InventoryItem>;
  private chemicals: Map<number, Chemical>;
  private referenceStandards: Map<number, ReferenceStandard>;
  private equipment: Map<number, Equipment>;
  private inventoryUsage: Map<number, typeof inventoryUsage.$inferSelect>;
  private testRequests: Map<number, TestRequest>;
  private samples: Map<number, typeof samples.$inferSelect>;
  private testAssignments: Map<number, TestAssignment>;
  private testResults: Map<number, TestResult>;
  private testWorksheets: Map<number, typeof testWorksheets.$inferSelect>;
  private stabilityStudies: Map<number, StabilityStudy>;
  private stabilityTimepoints: Map<number, StabilityTimepoint>;
  private pharmaceuticalMaterials: Map<number, PharmaceuticalMaterial>;
  private bottleUsage: Map<number, any>;
  
  currentId: Map<string, number>;
  sessionStore: session.Store;

  constructor() {
    this.users = new Map();
    this.activityLogs = new Map();
    this.products = new Map();
    this.productCategories = new Map();
    this.formulations = new Map();
    this.formulationIngredients = new Map();
    this.standards = new Map();
    this.standardVersions = new Map();
    this.testMethods = new Map();
    this.testMethodMaterials = new Map();
    this.specificationItems = new Map();
    this.inventoryItems = new Map();
    this.chemicals = new Map();
    this.referenceStandards = new Map();
    this.equipment = new Map();
    this.inventoryUsage = new Map();
    this.testRequests = new Map();
    this.samples = new Map();
    this.testAssignments = new Map();
    this.testResults = new Map();
    this.testWorksheets = new Map();
    this.stabilityStudies = new Map();
    this.stabilityTimepoints = new Map();
    this.pharmaceuticalMaterials = new Map();
    this.bottleUsage = new Map();
    
    this.currentId = new Map();
    this.currentId.set('user', 1);
    this.currentId.set('activityLog', 1);
    this.currentId.set('product', 1);
    this.currentId.set('productCategory', 1);
    this.currentId.set('formulation', 1);
    this.currentId.set('formulationIngredient', 1);
    this.currentId.set('standard', 1);
    this.currentId.set('standardVersion', 1);
    this.currentId.set('testMethod', 1);
    this.currentId.set('testMethodMaterial', 1);
    this.currentId.set('specificationItem', 1);
    this.currentId.set('inventoryItem', 1);
    this.currentId.set('chemical', 1);
    this.currentId.set('referenceStandard', 1);
    this.currentId.set('equipment', 1);
    this.currentId.set('inventoryUsage', 1);
    this.currentId.set('testRequest', 1);
    this.currentId.set('sample', 1);
    this.currentId.set('testAssignment', 1);
    this.currentId.set('testResult', 1);
    this.currentId.set('testWorksheet', 1);
    this.currentId.set('stabilityStudy', 1);
    this.currentId.set('stabilityTimepoint', 1);
    this.currentId.set('pharmaceuticalMaterial', 1);
    this.currentId.set('bottleUsage', 1);
    
    // Initialize session store
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000 // prune expired entries every 24h
    });

    // Initialize with default admin user
    this.createUser({
      username: "admin",
      password: "$2b$10$Kkr0R8JrfR5qbcmvwuuT7OcfavlMaBKEJV/LUQh5aXJZjXTXLpMXS", // password: admin123
      email: "admin@lab.com",
      fullName: "System Administrator",
      role: "admin",
      team: "management",
      position: "manager",
      isActive: true
    });
  }

  // Helper method to get next ID for a given entity
  private getNextId(entity: string): number {
    let currentId = this.currentId.get(entity) || 1;
    this.currentId.set(entity, currentId + 1);
    return currentId;
  }

  // User Management
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.getNextId('user');
    const now = new Date();
    const user: User = { 
      ...insertUser, 
      id, 
      createdAt: now,
      lastLogin: null
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: number, updates: Partial<User>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, ...updates };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async listUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async getUsersByRole(role: string): Promise<User[]> {
    // Map old role-based system to new team/position/admin-based system
    if (role === 'admin') {
      return Array.from(this.users.values()).filter(
        (user) => user.role === 'admin'
      );
    } else if (role === 'manager') {
      return Array.from(this.users.values()).filter(
        (user) => user.position === 'manager'
      );
    } else if (role === 'team_leader') {
      return Array.from(this.users.values()).filter(
        (user) => user.position === 'team_leader'
      );
    } else if (role === 'supervisor') {
      return Array.from(this.users.values()).filter(
        (user) => user.position === 'supervisor'
      );
    } else {
      // Default for basic members
      return Array.from(this.users.values()).filter(
        (user) => user.position === 'member'
      );
    }
  }
  
  async getUsersByTeam(team: string): Promise<User[]> {
    return Array.from(this.users.values()).filter(
      (user) => user.team === team
    );
  }
  
  async getUsersByPosition(position: string): Promise<User[]> {
    return Array.from(this.users.values()).filter(
      (user) => user.position === position
    );
  }

  // Activity Logs
  async createActivityLog(log: InsertActivityLog): Promise<ActivityLog> {
    const id = this.getNextId('activityLog');
    const now = new Date();
    const activityLog: ActivityLog = { 
      ...log, 
      id, 
      createdAt: now
    };
    this.activityLogs.set(id, activityLog);
    return activityLog;
  }

  async getActivityLogs(userId: number, limit: number = 10): Promise<ActivityLog[]> {
    return Array.from(this.activityLogs.values())
      .filter(log => log.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }

  // Products
  async getProduct(id: number): Promise<Product | undefined> {
    return this.products.get(id);
  }

  async getProductByCode(code: string): Promise<Product | undefined> {
    return Array.from(this.products.values()).find(
      (product) => product.code === code
    );
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    const id = this.getNextId('product');
    const now = new Date();
    const product: Product = { 
      ...insertProduct, 
      id, 
      createdAt: now
    };
    this.products.set(id, product);
    return product;
  }

  async updateProduct(id: number, updates: Partial<Product>): Promise<Product | undefined> {
    const product = this.products.get(id);
    if (!product) return undefined;
    
    const updatedProduct = { ...product, ...updates };
    this.products.set(id, updatedProduct);
    return updatedProduct;
  }

  async listProducts(): Promise<Product[]> {
    return Array.from(this.products.values());
  }

  // Formulations
  async getFormulation(id: number): Promise<Formulation | undefined> {
    return this.formulations.get(id);
  }

  async getFormulationsByProduct(productId: number): Promise<Formulation[]> {
    return Array.from(this.formulations.values())
      .filter(formulation => formulation.productId === productId);
  }

  async createFormulation(formulation: Omit<Formulation, 'id' | 'createdAt'>): Promise<Formulation> {
    const id = this.getNextId('formulation');
    const now = new Date();
    const newFormulation: Formulation = {
      ...formulation,
      id,
      createdAt: now
    };
    this.formulations.set(id, newFormulation);
    return newFormulation;
  }
  
  async listFormulations(): Promise<Formulation[]> {
    return Array.from(this.formulations.values());
  }
  
  async getFormulationIngredients(formulationId: number): Promise<FormulationIngredient[]> {
    return Array.from(this.formulationIngredients.values())
      .filter(ingredient => ingredient.formulationId === formulationId);
  }
  
  async addFormulationIngredient(ingredient: InsertFormulationIngredient): Promise<FormulationIngredient> {
    const id = this.getNextId('formulationIngredient');
    const formulationIngredient: FormulationIngredient = {
      ...ingredient,
      id
    };
    this.formulationIngredients.set(id, formulationIngredient);
    return formulationIngredient;
  }
  
  // Active Ingredients
  async getActiveIngredient(id: number): Promise<ActiveIngredient | undefined> {
    // Chúng ta hiện đang sử dụng lưu trữ trong bộ nhớ, nhưng có thể cần tạo thêm Map hoặc mảng mới
    // để lưu các active ingredients khi chuyển sang lưu trữ database thực sự
    return Array.from(this.formulationIngredients.values())
      .find(ingredient => ingredient.id === id) as unknown as ActiveIngredient;
  }
  
  async listActiveIngredients(): Promise<ActiveIngredient[]> {
    // Giả lập danh sách active ingredients rỗng cho memory storage
    return [];
  }
  
  async createActiveIngredient(ingredient: InsertActiveIngredient): Promise<ActiveIngredient> {
    // Giả lập tạo active ingredient cho memory storage
    const id = this.getNextId('activeIngredient');
    const now = new Date();
    const activeIngredient: ActiveIngredient = {
      ...ingredient,
      id,
      createdAt: now
    };
    // Ở đây chúng ta có thể thêm vào một Map mới để theo dõi các active ingredients
    return activeIngredient;
  }
  
  async updateActiveIngredient(id: number, updates: Partial<ActiveIngredient>): Promise<ActiveIngredient | undefined> {
    // Giả lập cập nhật active ingredient cho memory storage
    const existing = await this.getActiveIngredient(id);
    if (!existing) return undefined;
    
    // Tạo phiên bản cập nhật
    const updated: ActiveIngredient = {
      ...existing,
      ...updates,
      updatedAt: new Date()
    };
    
    return updated;
  }
  
  async getProductActiveIngredients(productId: number): Promise<ProductActiveIngredient[]> {
    // Giả lập danh sách product active ingredients rỗng cho memory storage
    return [];
  }
  
  async addProductActiveIngredient(ingredient: InsertProductActiveIngredient): Promise<ProductActiveIngredient> {
    // Giả lập tạo product active ingredient cho memory storage
    const id = this.getNextId('productActiveIngredient');
    const productActiveIngredient: ProductActiveIngredient = {
      ...ingredient,
      id
    };
    // Ở đây chúng ta có thể thêm vào một Map mới để theo dõi các product active ingredients
    return productActiveIngredient;
  }
  
  async updateProductActiveIngredient(productId: number, activeIngredientId: number, updates: { quantity?: number, unit?: string }): Promise<ProductActiveIngredient | undefined> {
    // Giả lập phương thức cập nhật active ingredient cho một sản phẩm
    // Thực tế, chúng ta sẽ tìm productActiveIngredient bằng productId và activeIngredientId, sau đó cập nhật
    return undefined;
  }
  
  async deleteProductActiveIngredient(productId: number, activeIngredientId: number): Promise<void> {
    // Phương thức này sẽ xóa liên kết giữa sản phẩm và thành phần hoạt tính
    // Không làm gì trong phiên bản memory storage vì chúng ta không lưu trữ product active ingredients
    return;
  }
  
  async deleteProduct(id: number): Promise<void> {
    // Xóa sản phẩm từ memory storage
    this.products.delete(id);
  }
  
  // Production Batches
  async getProductionBatch(id: number): Promise<ProductionBatch | undefined> {
    // Giả lập tìm production batch theo id cho memory storage
    return undefined;
  }
  
  async getBatchesByFormulation(formulationId: number): Promise<ProductionBatch[]> {
    // Giả lập danh sách production batches rỗng cho memory storage
    return [];
  }
  
  async createProductionBatch(batch: InsertProductionBatch): Promise<ProductionBatch> {
    // Giả lập tạo production batch cho memory storage
    const id = this.getNextId('productionBatch');
    const now = new Date();
    const productionBatch: ProductionBatch = {
      ...batch,
      id,
      createdAt: now
    };
    // Ở đây chúng ta có thể thêm vào một Map mới để theo dõi các production batches
    return productionBatch;
  }
  
  async updateProductionBatch(id: number, updates: Partial<ProductionBatch>): Promise<ProductionBatch | undefined> {
    // Giả lập cập nhật production batch cho memory storage
    // Trong triển khai thật, chúng ta sẽ tìm batch bằng id và cập nhật dữ liệu
    return undefined;
  }
  
  async listProductionBatches(): Promise<ProductionBatch[]> {
    // Giả lập danh sách production batches rỗng cho memory storage
    return [];
  }

  // Standards
  async getStandard(id: number): Promise<Standard | undefined> {
    return this.standards.get(id);
  }

  async getStandardByCode(code: string): Promise<Standard | undefined> {
    return Array.from(this.standards.values()).find(
      (standard) => standard.code === code
    );
  }

  async createStandard(insertStandard: InsertStandard): Promise<Standard> {
    const id = this.getNextId('standard');
    const now = new Date();
    const standard: Standard = { 
      ...insertStandard, 
      id, 
      createdAt: now,
      approvedAt: null
    };
    this.standards.set(id, standard);
    return standard;
  }

  async updateStandard(id: number, updates: Partial<Standard>): Promise<Standard | undefined> {
    const standard = this.standards.get(id);
    if (!standard) return undefined;
    
    const updatedStandard = { ...standard, ...updates };
    this.standards.set(id, updatedStandard);
    return updatedStandard;
  }

  async listStandards(): Promise<Standard[]> {
    return Array.from(this.standards.values());
  }

  async getStandardsByProduct(productId: number): Promise<Standard[]> {
    return Array.from(this.standards.values())
      .filter(standard => standard.productId === productId);
  }

  // Test Methods
  async getTestMethod(id: number): Promise<TestMethod | undefined> {
    return this.testMethods.get(id);
  }

  async getTestMethodsByStandard(standardId: number): Promise<TestMethod[]> {
    return Array.from(this.testMethods.values())
      .filter(method => method.standardId === standardId);
  }

  async createTestMethod(method: Omit<TestMethod, 'id' | 'createdAt'>): Promise<TestMethod> {
    const id = this.getNextId('testMethod');
    const now = new Date();
    const testMethod: TestMethod = {
      ...method,
      id,
      createdAt: now
    };
    this.testMethods.set(id, testMethod);
    return testMethod;
  }
  
  async getTestMethodMaterials(testMethodId: number): Promise<typeof testMethodMaterials.$inferSelect[]> {
    return Array.from(this.testMethodMaterials.values())
      .filter(material => material.testMethodId === testMethodId);
  }

  // Inventory
  async getInventoryItem(id: number): Promise<InventoryItem | undefined> {
    return this.inventoryItems.get(id);
  }

  async createInventoryItem(insertItem: InsertInventoryItem): Promise<InventoryItem> {
    const id = this.getNextId('inventoryItem');
    const now = new Date();
    const item: InventoryItem = { 
      ...insertItem, 
      id, 
      createdAt: now
    };
    this.inventoryItems.set(id, item);
    return item;
  }

  async listInventoryItems(): Promise<InventoryItem[]> {
    return Array.from(this.inventoryItems.values());
  }

  async getChemical(id: number): Promise<Chemical | undefined> {
    return this.chemicals.get(id);
  }

  async getEquipment(id: number): Promise<Equipment | undefined> {
    return this.equipment.get(id);
  }

  async getReferenceStandard(id: number): Promise<ReferenceStandard | undefined> {
    return this.referenceStandards.get(id);
  }

  // Test Requests
  async getTestRequest(id: number): Promise<TestRequest | undefined> {
    return this.testRequests.get(id);
  }

  async createTestRequest(insertRequest: InsertTestRequest): Promise<TestRequest> {
    const id = this.getNextId('testRequest');
    const testRequest: TestRequest = { 
      ...insertRequest, 
      id
    };
    this.testRequests.set(id, testRequest);
    return testRequest;
  }

  async updateTestRequest(id: number, updates: Partial<TestRequest>): Promise<TestRequest | undefined> {
    const request = this.testRequests.get(id);
    if (!request) return undefined;
    
    const updatedRequest = { ...request, ...updates };
    this.testRequests.set(id, updatedRequest);
    return updatedRequest;
  }

  async listTestRequests(): Promise<TestRequest[]> {
    return Array.from(this.testRequests.values());
  }

  async getActiveTestRequests(): Promise<TestRequest[]> {
    return Array.from(this.testRequests.values())
      .filter(request => ['pending', 'received', 'assigned', 'testing'].includes(request.status));
  }

  // Test Assignments
  async getTestAssignment(id: number): Promise<TestAssignment | undefined> {
    return this.testAssignments.get(id);
  }

  async createTestAssignment(insertAssignment: InsertTestAssignment): Promise<TestAssignment> {
    const id = this.getNextId('testAssignment');
    const assignment: TestAssignment = { 
      ...insertAssignment, 
      id
    };
    this.testAssignments.set(id, assignment);
    return assignment;
  }

  async updateTestAssignment(id: number, updates: Partial<TestAssignment>): Promise<TestAssignment | undefined> {
    const assignment = this.testAssignments.get(id);
    if (!assignment) return undefined;
    
    const updatedAssignment = { ...assignment, ...updates };
    this.testAssignments.set(id, updatedAssignment);
    return updatedAssignment;
  }

  async getAssignmentsByUser(userId: number): Promise<TestAssignment[]> {
    return Array.from(this.testAssignments.values())
      .filter(assignment => assignment.assignedTo === userId)
      .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  }

  async getTodayAssignments(userId: number): Promise<TestAssignment[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    return Array.from(this.testAssignments.values())
      .filter(assignment => 
        assignment.assignedTo === userId && 
        assignment.dueDate >= today && 
        assignment.dueDate < tomorrow
      );
  }
  
  async listTestAssignments(): Promise<TestAssignment[]> {
    return Array.from(this.testAssignments.values());
  }

  // Test Results
  async getTestResult(id: number): Promise<TestResult | undefined> {
    return this.testResults.get(id);
  }

  async createTestResult(insertResult: InsertTestResult): Promise<TestResult> {
    const id = this.getNextId('testResult');
    const result: TestResult = { 
      ...insertResult, 
      id
    };
    this.testResults.set(id, result);
    return result;
  }

  async updateTestResult(id: number, updates: Partial<TestResult>): Promise<TestResult | undefined> {
    const result = this.testResults.get(id);
    if (!result) return undefined;
    
    const updatedResult = { ...result, ...updates };
    this.testResults.set(id, updatedResult);
    return updatedResult;
  }

  async getResultsByAssignment(assignmentId: number): Promise<TestResult[]> {
    return Array.from(this.testResults.values())
      .filter(result => result.testAssignmentId === assignmentId);
  }
  
  async listTestResults(): Promise<TestResult[]> {
    return Array.from(this.testResults.values());
  }
  
  // Bottle Tracking
  async createBottleUsage(usage: any): Promise<any> {
    // Giả lập tạo bottle usage cho memory storage
    const id = this.getNextId('bottleUsage');
    const now = new Date();
    const bottleUsage = { 
      ...usage, 
      id, 
      created_at: now
    };
    // Lưu ý: thực tế chúng ta cần thêm Map cho bottle_usage trong constructor
    return bottleUsage;
  }
  
  async getBottleUsageHistory(bottleId: number, bottleType: string): Promise<any[]> {
    // Giả lập lịch sử sử dụng chai rỗng cho memory storage
    return [];
  }
  
  async getBottlesUsedInTestRequest(testRequestId: number): Promise<any[]> {
    // Giả lập danh sách chai sử dụng trong test request rỗng cho memory storage
    return [];
  }

  // Stability Studies
  async getStabilityStudy(id: number): Promise<StabilityStudy | undefined> {
    return this.stabilityStudies.get(id);
  }

  async getStabilityStudiesByBatch(batchId: number): Promise<StabilityStudy[]> {
    return Array.from(this.stabilityStudies.values())
      .filter(study => study.batchId === batchId);
  }

  async createStabilityStudy(study: InsertStabilityStudy): Promise<StabilityStudy> {
    const id = this.getNextId('stabilityStudy');
    const now = new Date();
    const stabilityStudy: StabilityStudy = { 
      ...study, 
      id, 
      createdAt: now
    };
    this.stabilityStudies.set(id, stabilityStudy);
    return stabilityStudy;
  }

  async updateStabilityStudy(id: number, updates: Partial<StabilityStudy>): Promise<StabilityStudy | undefined> {
    const study = this.stabilityStudies.get(id);
    if (!study) return undefined;
    
    const updatedStudy = { ...study, ...updates };
    this.stabilityStudies.set(id, updatedStudy);
    return updatedStudy;
  }

  async listStabilityStudies(): Promise<StabilityStudy[]> {
    return Array.from(this.stabilityStudies.values());
  }

  // Stability Timepoints
  async getStabilityTimepoint(id: number): Promise<StabilityTimepoint | undefined> {
    return this.stabilityTimepoints.get(id);
  }

  async getTimepointsByStudy(studyId: number): Promise<StabilityTimepoint[]> {
    return Array.from(this.stabilityTimepoints.values())
      .filter(timepoint => timepoint.studyId === studyId)
      .sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime());
  }

  async createStabilityTimepoint(timepoint: InsertStabilityTimepoint): Promise<StabilityTimepoint> {
    const id = this.getNextId('stabilityTimepoint');
    const stabilityTimepoint: StabilityTimepoint = { 
      ...timepoint, 
      id
    };
    this.stabilityTimepoints.set(id, stabilityTimepoint);
    return stabilityTimepoint;
  }

  async updateStabilityTimepoint(id: number, updates: Partial<StabilityTimepoint>): Promise<StabilityTimepoint | undefined> {
    const timepoint = this.stabilityTimepoints.get(id);
    if (!timepoint) return undefined;
    
    const updatedTimepoint = { ...timepoint, ...updates };
    this.stabilityTimepoints.set(id, updatedTimepoint);
    return updatedTimepoint;
  }

  async getUpcomingTimepoints(days: number): Promise<StabilityTimepoint[]> {
    const now = new Date();
    const future = new Date(now);
    future.setDate(future.getDate() + days);

    return Array.from(this.stabilityTimepoints.values())
      .filter(timepoint => {
        const timepointDate = new Date(timepoint.scheduledDate);
        return timepoint.status === 'scheduled' && 
               timepointDate >= now && 
               timepointDate <= future;
      })
      .sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime());
  }

  // Pharmaceutical Materials
  async getPharmaceuticalMaterial(id: number): Promise<PharmaceuticalMaterial | undefined> {
    return this.pharmaceuticalMaterials.get(id);
  }

  async getPharmaceuticalMaterialByCode(code: string): Promise<PharmaceuticalMaterial | undefined> {
    return Array.from(this.pharmaceuticalMaterials.values()).find(
      (material) => material.code === code
    );
  }

  async createPharmaceuticalMaterial(material: InsertPharmaceuticalMaterial): Promise<PharmaceuticalMaterial> {
    const id = this.getNextId('pharmaceuticalMaterial');
    const now = new Date();
    const pharmaceuticalMaterial: PharmaceuticalMaterial = { 
      ...material, 
      id, 
      createdAt: now,
      updatedAt: null
    };
    this.pharmaceuticalMaterials.set(id, pharmaceuticalMaterial);
    return pharmaceuticalMaterial;
  }

  async updatePharmaceuticalMaterial(id: number, updates: Partial<PharmaceuticalMaterial>): Promise<PharmaceuticalMaterial | undefined> {
    const material = this.pharmaceuticalMaterials.get(id);
    if (!material) return undefined;
    
    const now = new Date();
    const updatedMaterial = { 
      ...material, 
      ...updates,
      updatedAt: now
    };
    this.pharmaceuticalMaterials.set(id, updatedMaterial);
    return updatedMaterial;
  }

  async listPharmaceuticalMaterials(): Promise<PharmaceuticalMaterial[]> {
    return Array.from(this.pharmaceuticalMaterials.values());
  }

  async getPharmaceuticalMaterialsByType(type: string): Promise<PharmaceuticalMaterial[]> {
    return Array.from(this.pharmaceuticalMaterials.values())
      .filter(material => material.materialType === type);
  }

  // Bottle Tracking Functions
  async createBottleUsage(usage: { bottleId: number; testRequestId: number; userId: number; quantity: number; unit: string }): Promise<any> {
    const id = this.getNextId('bottleUsage');
    const now = new Date();
    const bottleUsage = {
      id,
      bottleId: usage.bottleId,
      testRequestId: usage.testRequestId,
      userId: usage.userId,
      quantity: usage.quantity,
      unit: usage.unit,
      usedAt: now
    };
    this.bottleUsage.set(id, bottleUsage);
    return bottleUsage;
  }
  
  async getBottleUsageHistory(bottleId: number): Promise<any[]> {
    return Array.from(this.bottleUsage.values())
      .filter(usage => usage.bottleId === bottleId)
      .sort((a, b) => b.usedAt.getTime() - a.usedAt.getTime());
  }
  
  async getBottlesUsedInTestRequest(testRequestId: number): Promise<any[]> {
    return Array.from(this.bottleUsage.values())
      .filter(usage => usage.testRequestId === testRequestId);
  }
}

// Use SQLite storage due to PostgreSQL connection issues
import { SQLiteStorage } from "./sqlite-storage";
export const storage = new SQLiteStorage();


