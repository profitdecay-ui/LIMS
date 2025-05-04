/**
 * Script để tạo các bảng còn thiếu và thêm các cột còn thiếu trong cơ sở dữ liệu
 */

const path = require('path');
const Database = require('better-sqlite3');

// Đường dẫn tới file SQLite database
const dbPath = path.join(__dirname, 'pharma_lims.sqlite');
console.log(`Kết nối tới cơ sở dữ liệu tại: ${dbPath}`);

// Kết nối đến database
const db = new Database(dbPath);

// Kiểm tra và tạo bảng nếu chưa tồn tại
function tableExists(tableName) {
  const result = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`).get(tableName);
  return result !== undefined;
}

// Kiểm tra nếu một cột tồn tại trong bảng
function columnExists(tableName, columnName) {
  try {
    const stmt = db.prepare(`SELECT ${columnName} FROM ${tableName} LIMIT 1`);
    stmt.get();
    return true;
  } catch (error) {
    return false;
  }
}

// Function để tạo bảng test_requests nếu chưa tồn tại
function createTestRequestsTable() {
  if (!tableExists('test_requests')) {
    console.log('Tạo bảng test_requests...');
    db.exec(`
      CREATE TABLE test_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        request_id TEXT NOT NULL,
        product_id INTEGER,
        batch_id INTEGER,
        test_type TEXT NOT NULL,
        status TEXT DEFAULT 'pending',
        priority TEXT DEFAULT 'normal',
        requested_by INTEGER,
        assigned_to INTEGER,
        request_date TEXT DEFAULT CURRENT_TIMESTAMP,
        completion_date TEXT,
        comments TEXT,
        requirements TEXT,
        test_methods TEXT,
        result_summary TEXT,
        FOREIGN KEY (product_id) REFERENCES products(id),
        FOREIGN KEY (batch_id) REFERENCES production_batches(id),
        FOREIGN KEY (requested_by) REFERENCES users(id),
        FOREIGN KEY (assigned_to) REFERENCES users(id)
      )
    `);
    console.log('Bảng test_requests đã được tạo thành công');
  } else {
    console.log('Bảng test_requests đã tồn tại');
  }
}

// Function để thêm cột product_id vào bảng formulations nếu chưa tồn tại
function addProductIdToFormulations() {
  if (tableExists('formulations') && !columnExists('formulations', 'product_id')) {
    console.log('Thêm cột product_id vào bảng formulations...');
    db.exec(`
      ALTER TABLE formulations ADD COLUMN product_id INTEGER;
    `);
    console.log('Đã thêm cột product_id vào bảng formulations');
  } else if (!tableExists('formulations')) {
    console.log('Tạo bảng formulations...');
    db.exec(`
      CREATE TABLE formulations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER,
        name TEXT NOT NULL,
        version TEXT NOT NULL,
        status TEXT DEFAULT 'draft',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT,
        details TEXT,
        FOREIGN KEY (product_id) REFERENCES products(id)
      )
    `);
    console.log('Bảng formulations đã được tạo thành công');
  } else {
    console.log('Bảng formulations và cột product_id đã tồn tại');
  }
}

// Function để thêm cột code vào bảng inventory_items nếu chưa tồn tại
function addCodeToInventoryItems() {
  if (tableExists('inventory_items') && !columnExists('inventory_items', 'code')) {
    console.log('Thêm cột code vào bảng inventory_items...');
    db.exec(`
      ALTER TABLE inventory_items ADD COLUMN code TEXT;
    `);
    console.log('Đã thêm cột code vào bảng inventory_items');
  } else if (!tableExists('inventory_items')) {
    console.log('Tạo bảng inventory_items...');
    db.exec(`
      CREATE TABLE inventory_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL,
        name TEXT NOT NULL,
        code TEXT,
        manufacturer TEXT,
        lot_number TEXT,
        received_date TEXT,
        expiry_date TEXT,
        quantity REAL,
        unit TEXT,
        storage_location TEXT,
        status TEXT DEFAULT 'active',
        comments TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT
      )
    `);
    console.log('Bảng inventory_items đã được tạo thành công');
  } else {
    console.log('Bảng inventory_items và cột code đã tồn tại');
  }
}

// Tạo bảng nếu cần
try {
  db.exec('BEGIN TRANSACTION');
  
  createTestRequestsTable();
  addProductIdToFormulations();
  addCodeToInventoryItems();
  
  // Tạo thêm các bảng liên quan nếu cần
  if (!tableExists('test_assignments')) {
    console.log('Tạo bảng test_assignments...');
    db.exec(`
      CREATE TABLE test_assignments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        test_request_id INTEGER NOT NULL,
        analyst_id INTEGER NOT NULL,
        status TEXT DEFAULT 'pending',
        assigned_date TEXT DEFAULT CURRENT_TIMESTAMP,
        start_date TEXT,
        completion_date TEXT,
        comments TEXT,
        FOREIGN KEY (test_request_id) REFERENCES test_requests(id),
        FOREIGN KEY (analyst_id) REFERENCES users(id)
      )
    `);
    console.log('Bảng test_assignments đã được tạo thành công');
  }
  
  if (!tableExists('test_results')) {
    console.log('Tạo bảng test_results...');
    db.exec(`
      CREATE TABLE test_results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        assignment_id INTEGER NOT NULL,
        parameter TEXT NOT NULL,
        result TEXT,
        unit TEXT,
        status TEXT DEFAULT 'pending',
        performed_date TEXT DEFAULT CURRENT_TIMESTAMP,
        verified_by INTEGER,
        verified_date TEXT,
        comments TEXT,
        raw_data TEXT,
        FOREIGN KEY (assignment_id) REFERENCES test_assignments(id),
        FOREIGN KEY (verified_by) REFERENCES users(id)
      )
    `);
    console.log('Bảng test_results đã được tạo thành công');
  }
  
  if (!tableExists('production_batches')) {
    console.log('Tạo bảng production_batches...');
    db.exec(`
      CREATE TABLE production_batches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        formulation_id INTEGER NOT NULL,
        batch_number TEXT NOT NULL,
        manufacture_date TEXT,
        expiry_date TEXT,
        lot_size REAL,
        lot_unit TEXT,
        status TEXT DEFAULT 'planned',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        comments TEXT,
        batch_type TEXT DEFAULT 'production',
        FOREIGN KEY (formulation_id) REFERENCES formulations(id)
      )
    `);
    console.log('Bảng production_batches đã được tạo thành công');
  }
  
  db.exec('COMMIT');
  console.log('Đã cập nhật cơ sở dữ liệu thành công!');
} catch (error) {
  db.exec('ROLLBACK');
  console.error('Lỗi khi cập nhật cơ sở dữ liệu:', error);
}

// Đóng kết nối
db.close();