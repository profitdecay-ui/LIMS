import Database from 'better-sqlite3';
import bcrypt from 'bcrypt';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import * as fs from 'fs';

// Get directory path
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Path to the database file in the project root
const dbPath = join(__dirname, 'pharma_lims.sqlite');
console.log(`Creating SQLite database at: ${dbPath}`);

// Check if database file exists and remove it if it does
if (fs.existsSync(dbPath)) {
  console.log('Removing existing database file');
  fs.unlinkSync(dbPath);
}

// Attempt to remove WAL and SHM files if they exist
try {
  if (fs.existsSync(`${dbPath}-wal`)) fs.unlinkSync(`${dbPath}-wal`);
  if (fs.existsSync(`${dbPath}-shm`)) fs.unlinkSync(`${dbPath}-shm`);
} catch (err) {
  console.log('Error cleaning up WAL/SHM files:', err.message);
}

// Create a new database connection
const sqlite = new Database(dbPath);
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');

// Initialize the database with schema
async function initializeDatabase() {
  try {
    console.log('Initializing SQLite database with schema');

    // Create tables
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
        description TEXT,
        quantity REAL,
        unit TEXT,
        details TEXT,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        createdBy INTEGER NOT NULL
      );
      
      -- Bảng chemicals
      CREATE TABLE IF NOT EXISTS chemicals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        inventory_item_id INTEGER NOT NULL,
        cas_number TEXT,
        molecular_formula TEXT,
        molecular_weight REAL,
        manufacturer TEXT,
        supplier TEXT,
        batch_number TEXT,
        received_date DATE,
        expiry_date DATE,
        storage_condition TEXT,
        purity TEXT,
        grade TEXT,
        testing_standard TEXT,
        FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE CASCADE
      );
      
      -- Bảng equipment
      CREATE TABLE IF NOT EXISTS equipment (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        inventory_item_id INTEGER NOT NULL,
        model TEXT,
        serial_number TEXT,
        manufacturer TEXT,
        purchase_date DATE,
        warranty_end_date DATE,
        last_maintenance_date DATE,
        next_maintenance_date DATE,
        last_calibration_date DATE,
        next_calibration_date DATE,
        location TEXT,
        status TEXT DEFAULT 'active',
        responsible_person TEXT,
        FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE CASCADE
      );
      
      -- Bảng reference standards
      CREATE TABLE IF NOT EXISTS reference_standards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        inventory_item_id INTEGER NOT NULL,
        batch_number TEXT,
        certificate_number TEXT,
        purity TEXT,
        manufacturer TEXT,
        received_date DATE,
        expiry_date DATE,
        storage_condition TEXT,
        testing_standard TEXT,
        FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE CASCADE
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

// Run the initialization
initializeDatabase().then(() => {
  console.log('Database setup complete');
  sqlite.close();
}).catch(err => {
  console.error('Database setup failed:', err);
  sqlite.close();
});