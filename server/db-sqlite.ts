import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import * as fs from 'fs';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import bcrypt from 'bcrypt';

// Get directory path
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Đường dẫn đến database trong thư mục gốc của dự án
// (đặt ở thư mục gốc để tránh lỗi I/O trong môi trường Replit)
const dbPath = join(__dirname, '..', 'pharma_lims.sqlite');
console.log(`Using SQLite database at: ${dbPath}`);

// Create database connection
export const sqlite = new Database(dbPath);
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');
export const db = drizzle(sqlite);

// Function to initialize the database
export async function initializeDatabase() {
  try {
    console.log('Checking SQLite database initialization');

    // Check if users table exists
    const tableExists = sqlite.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='users'"
    ).get();

    if (tableExists) {
      console.log('Database already initialized, skipping initialization');
      return;
    }

    console.log('Initializing SQLite database with schema');

    // Create users table
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        "fullName" TEXT NOT NULL,
        role TEXT NOT NULL,
        team TEXT NOT NULL DEFAULT '',
        position TEXT NOT NULL DEFAULT '',
        "avatarUrl" TEXT,
        "isActive" INTEGER DEFAULT 1,
        password TEXT NOT NULL,
        "createdAt" TEXT DEFAULT CURRENT_TIMESTAMP,
        "lastLogin" TEXT
      );
      
      CREATE TABLE IF NOT EXISTS activity_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER NOT NULL,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        details TEXT,
        "createdAt" TEXT DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        sequence INTEGER,
        registrationNumber TEXT,
        dosageForm TEXT,
        categoryId INTEGER,
        description TEXT,
        attributes TEXT,
        status TEXT NOT NULL DEFAULT 'draft',
        "createdAt" TEXT DEFAULT CURRENT_TIMESTAMP,
        createdBy INTEGER NOT NULL,
        researcherId INTEGER,
        qualityManagerId INTEGER
      );
      
      CREATE TABLE IF NOT EXISTS active_ingredients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        manufacturer TEXT NOT NULL,
        testingStandard TEXT NOT NULL,
        code TEXT UNIQUE NOT NULL,
        "createdAt" TEXT DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TEXT
      );
      
      CREATE TABLE IF NOT EXISTS product_active_ingredients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        productId INTEGER NOT NULL,
        activeIngredientId INTEGER NOT NULL,
        quantity REAL,
        unit TEXT
      );
      
      CREATE TABLE IF NOT EXISTS formulations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        productId INTEGER NOT NULL,
        version TEXT NOT NULL,
        name TEXT NOT NULL,
        code TEXT NOT NULL,
        effectiveDate TEXT,
        expiryDate TEXT,
        status TEXT NOT NULL DEFAULT 'draft',
        description TEXT,
        createdBy INTEGER NOT NULL,
        "createdAt" TEXT DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE TABLE IF NOT EXISTS formulation_ingredients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        formulationId INTEGER NOT NULL,
        type TEXT NOT NULL,
        itemId INTEGER NOT NULL,
        quantity REAL NOT NULL,
        actualQuantity REAL,
        unit TEXT NOT NULL,
        function TEXT,
        itemName TEXT,
        manufacturer TEXT,
        standard TEXT
      );
      
      CREATE TABLE IF NOT EXISTS production_batches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        batch_number TEXT NOT NULL UNIQUE,
        formulation_id INTEGER NOT NULL,
        production_date DATE NOT NULL DEFAULT CURRENT_DATE,
        expiry_date DATE,
        quantity REAL NOT NULL,
        unit TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        manufacturing_site TEXT,
        notes TEXT,
        created_by INTEGER NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        completed_at TIMESTAMP,
        quality_check_status TEXT DEFAULT 'pending',
        quality_check_notes TEXT,
        batch_type TEXT DEFAULT 'production',
        FOREIGN KEY (formulation_id) REFERENCES formulations(id),
        FOREIGN KEY (created_by) REFERENCES users(id)
      );
      
      CREATE TABLE IF NOT EXISTS standards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        version TEXT NOT NULL,
        product_id INTEGER,
        formulation_id INTEGER,
        effective_date TEXT,
        expiry_date TEXT,
        description TEXT,
        details TEXT,
        requirements TEXT,
        status TEXT NOT NULL DEFAULT 'draft',
        created_by INTEGER NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        approved_by INTEGER,
        approved_at TEXT
      );
      
      -- Bảng theo dõi sử dụng chất đối chiếu hóa học
      CREATE TABLE IF NOT EXISTS reference_standard_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT NOT NULL,
        name TEXT NOT NULL,
        lotNumber TEXT,
        manufacturer TEXT,
        controlNumber TEXT,
        expDate DATE,
        originalAmount TEXT,
        purity TEXT,
        storageLocation TEXT,
        referenceDocument TEXT,
        receiveDate DATE,
        testResult TEXT,
        quantity REAL,
        packageQuantity REAL,
        currentAmount REAL,
        note TEXT,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        createdBy INTEGER NOT NULL
      );
      
      -- Bảng theo dõi thiết bị
      CREATE TABLE IF NOT EXISTS equipment_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        code TEXT NOT NULL,
        receiveDate DATE,
        yearManufacture TEXT,
        supplier TEXT,
        serialNumber TEXT,
        manufacturer TEXT,
        documentNumber TEXT,
        deliveryMethod TEXT,
        receiver TEXT,
        status TEXT NOT NULL DEFAULT 'active',
        qualityScore TEXT,
        responsible TEXT,
        note TEXT,
        location TEXT,
        totalUsageMonths TEXT,
        inventory TEXT,
        model TEXT,
        purchaseDate DATE,
        installDate DATE,
        maintenanceFrequency TEXT,
        lastMaintenanceDate DATE,
        nextMaintenanceDate DATE,
        calibrationFrequency TEXT,
        lastCalibrationDate DATE,
        nextCalibrationDate DATE,
        validationFrequency TEXT,
        lastValidationDate DATE,
        nextValidationDate DATE,
        iQDate DATE,
        oQDate DATE,
        pQDate DATE,
        status1 TEXT,
        status2 TEXT,
        status3 TEXT,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        createdBy INTEGER NOT NULL
      );
      
      -- Bảng dung dịch chuẩn
      CREATE TABLE IF NOT EXISTS standard_solutions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        code TEXT NOT NULL,
        expiryPeriod TEXT,
        usagePeriod TEXT,
        preparedBy TEXT,
        preparedDate DATE,
        referenceNumber1 TEXT,
        verifier1 TEXT,
        verificationDate1 DATE,
        referenceNumber2 TEXT,
        verifier2 TEXT,
        verificationDate2 DATE,
        referenceNumber3 TEXT,
        expiryDate DATE,
        notes TEXT,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        createdBy INTEGER NOT NULL
      );
      
      -- Bảng thuốc thử pha sẵn
      CREATE TABLE IF NOT EXISTS prepared_reagents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        stt TEXT,
        name TEXT NOT NULL,
        code TEXT NOT NULL,
        expiryMDA TEXT,
        expiryCode TEXT,
        maker TEXT,
        prepDate DATE,
        controlNumber1 TEXT,
        tester1 TEXT,
        testDate1 DATE,
        controlNumber2 TEXT,
        tester2 TEXT,
        testDate2 DATE,
        controlNumber3 TEXT,
        tester3 TEXT,
        testDate3 DATE,
        controlNumber4 TEXT,
        tester4 TEXT,
        testDate4 DATE,
        controlNumber5 TEXT,
        tester5 TEXT,
        testDate5 DATE,
        expiryDate DATE,
        notes TEXT,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        createdBy INTEGER NOT NULL
      );
      
      -- Bảng inventory_items
      CREATE TABLE IF NOT EXISTS inventory_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        createdBy INTEGER NOT NULL
      );
      
      -- Bảng theo dõi yêu cầu kiểm nghiệm
      CREATE TABLE IF NOT EXISTS test_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT NOT NULL,
        name TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending', -- pending, in_progress, completed, rejected
        notes TEXT,
        request_date DATE NOT NULL,
        completion_date DATE,
        requested_by INTEGER NOT NULL,
        assigned_to INTEGER,
        product_id INTEGER,
        batch_number TEXT,
        test_type TEXT NOT NULL, -- quality_control, stability, research, validation
        priority TEXT DEFAULT 'normal', -- low, normal, high, urgent
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_by INTEGER NOT NULL,
        FOREIGN KEY (requested_by) REFERENCES users(id),
        FOREIGN KEY (assigned_to) REFERENCES users(id),
        FOREIGN KEY (product_id) REFERENCES products(id),
        FOREIGN KEY (created_by) REFERENCES users(id)
      );
      
      -- Bảng theo dõi sử dụng chai hóa chất
      CREATE TABLE IF NOT EXISTS bottle_usage (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        bottle_id INTEGER NOT NULL,
        bottle_type TEXT NOT NULL, -- chemical, reference_standard, standard_solution, prepared_reagent
        test_request_id INTEGER NOT NULL,
        usage_date DATE NOT NULL,
        quantity REAL,
        unit TEXT,
        purpose TEXT,
        notes TEXT,
        used_by INTEGER NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (test_request_id) REFERENCES test_requests(id),
        FOREIGN KEY (used_by) REFERENCES users(id)
      );
    `);

    // Hash password for admin user
    const password = await bcrypt.hash('admin123', 10);

    // Insert admin user
    sqlite.prepare(`
      INSERT INTO users (username, email, "fullName", role, team, position, password)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run('admin', 'admin@example.com', 'Admin User', 'admin', 'management', 'admin', password);

    console.log('Database initialized successfully with SQLite');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
}