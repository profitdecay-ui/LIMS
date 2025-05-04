// Tạo bảng để theo dõi sử dụng chai hóa chất
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const db = new Database(path.join(__dirname, 'pharma_lims.sqlite'));

function createTables() {
  console.log('Creating bottle tracking tables...');
  
  // Tạo bảng test_requests nếu chưa tồn tại
  db.exec(`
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
    )
  `);
  
  // Tạo bảng bottle_usage để theo dõi việc sử dụng chai hóa chất
  db.exec(`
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
    )
  `);
  
  console.log('Tables created successfully!');
}

try {
  createTables();
} catch (error) {
  console.error('Error creating tables:', error);
}