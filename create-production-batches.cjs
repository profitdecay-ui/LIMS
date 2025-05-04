/**
 * Script để tạo bảng production_batches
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

// Tạo bảng nếu cần
try {
  db.exec('BEGIN TRANSACTION');
  
  if (!tableExists('production_batches')) {
    console.log('Tạo bảng production_batches...');
    db.exec(`
      CREATE TABLE production_batches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER,
        formulation_id INTEGER,
        batch_number TEXT NOT NULL,
        manufacture_date TEXT,
        expiry_date TEXT,
        lot_size REAL,
        lot_unit TEXT,
        status TEXT DEFAULT 'planned',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        comments TEXT,
        batch_type TEXT DEFAULT 'production',
        FOREIGN KEY (product_id) REFERENCES products(id),
        FOREIGN KEY (formulation_id) REFERENCES formulations(id)
      )
    `);
    console.log('Bảng production_batches đã được tạo thành công');
  } else {
    // Kiểm tra và thêm cột product_id nếu cần
    try {
      db.prepare('SELECT product_id FROM production_batches LIMIT 1').get();
      console.log('Cột product_id đã tồn tại trong bảng production_batches');
    } catch (error) {
      console.log('Thêm cột product_id vào bảng production_batches...');
      db.exec('ALTER TABLE production_batches ADD COLUMN product_id INTEGER REFERENCES products(id)');
      console.log('Đã thêm cột product_id vào bảng production_batches');
    }
  }
  
  db.exec('COMMIT');
  console.log('Đã cập nhật cơ sở dữ liệu thành công!');
} catch (error) {
  db.exec('ROLLBACK');
  console.error('Lỗi khi cập nhật cơ sở dữ liệu:', error);
}

// Đóng kết nối
db.close();