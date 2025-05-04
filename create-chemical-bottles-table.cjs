// Sử dụng .cjs extension để chỉ định script này là CommonJS module
const fs = require('fs');
const sqlite3 = require('better-sqlite3');

// Đường dẫn đến file cơ sở dữ liệu
const dbPath = 'pharma_lims.sqlite';

// Kiểm tra file cơ sở dữ liệu tồn tại
if (!fs.existsSync(dbPath)) {
  console.error(`Database file ${dbPath} does not exist!`);
  process.exit(1);
}

// Tạo kết nối đến cơ sở dữ liệu
const db = sqlite3(dbPath);

// Bắt đầu transaction
try {
  db.exec('BEGIN TRANSACTION;');

  // Kiểm tra xem bảng chemical_bottles đã tồn tại chưa
  const checkTable = db.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name='chemical_bottles';
  `).get();

  if (!checkTable) {
    console.log('Creating chemical_bottles table...');
    
    // Tạo bảng chemical_bottles
    db.exec(`
      CREATE TABLE chemical_bottles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        chemical_id INTEGER NOT NULL,
        bottle_number TEXT,
        batch_number TEXT,
        concentration TEXT,
        entry_date TEXT,
        expiry_date TEXT,
        open_date TEXT,
        opener TEXT,
        delivery_person TEXT,
        receiver TEXT,
        note TEXT,
        status TEXT DEFAULT 'active',
        created_by INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (chemical_id) REFERENCES chemicals(id) ON DELETE CASCADE
      );
    `);
    
    console.log('Table chemical_bottles created successfully!');
  } else {
    console.log('Table chemical_bottles already exists.');
  }
  
  // Commit transaction
  db.exec('COMMIT;');
  console.log('Database updated successfully!');

} catch (err) {
  // Rollback transaction if there's an error
  db.exec('ROLLBACK;');
  console.error('Error updating database:', err.message);
} finally {
  // Đóng kết nối
  db.close();
}