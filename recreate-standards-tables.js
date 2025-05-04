/**
 * Script to delete and recreate the standards related tables
 */
import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Get directory path for ESM module
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Database path
const dbPath = join(__dirname, 'pharma_lims.sqlite');
console.log(`Using SQLite database at: ${dbPath}`);

// Create database connection
const sqlite = new Database(dbPath);
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');

console.log('Starting standards tables recreation...');

// First, delete the related tables
console.log('Dropping existing standards related tables...');

// Drop tables in reverse order of dependencies
sqlite.exec(`DROP TABLE IF EXISTS standard_formulations;`);
sqlite.exec(`DROP TABLE IF EXISTS test_methods;`);
sqlite.exec(`DROP TABLE IF EXISTS standard_documents;`);
sqlite.exec(`DROP TABLE IF EXISTS standards;`);

console.log('All standards tables dropped successfully.');

// Now recreate the tables
console.log('Creating standards table...');
sqlite.exec(`
CREATE TABLE standards (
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
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  approved_by INTEGER,
  approved_at TEXT,
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (formulation_id) REFERENCES formulations(id),
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (approved_by) REFERENCES users(id)
);
`);
console.log('Standards table created successfully.');

console.log('Creating standard_formulations table...');
sqlite.exec(`
CREATE TABLE standard_formulations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  standard_id INTEGER NOT NULL,
  formulation_id INTEGER NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(standard_id, formulation_id),
  FOREIGN KEY (standard_id) REFERENCES standards(id) ON DELETE CASCADE,
  FOREIGN KEY (formulation_id) REFERENCES formulations(id) ON DELETE CASCADE
);
`);
console.log('Standard_formulations table created successfully.');

console.log('Creating test_methods table...');
sqlite.exec(`
CREATE TABLE test_methods (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  standard_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  requirements TEXT,
  details TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (standard_id) REFERENCES standards(id) ON DELETE CASCADE
);
`);
console.log('Test_methods table created successfully.');

console.log('Creating standard_documents table...');
sqlite.exec(`
CREATE TABLE IF NOT EXISTS standard_documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  standard_id INTEGER NOT NULL,
  original_filename TEXT NOT NULL,
  stored_filename TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  file_path TEXT NOT NULL,
  content_text TEXT,
  version TEXT NOT NULL,
  is_latest_version INTEGER NOT NULL DEFAULT 1,
  uploaded_by INTEGER NOT NULL,
  uploaded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  description TEXT,
  metadata TEXT,
  FOREIGN KEY (standard_id) REFERENCES standards(id) ON DELETE CASCADE,
  FOREIGN KEY (uploaded_by) REFERENCES users(id)
);
`);
console.log('Standard_documents table created successfully.');

console.log('All standards tables have been successfully recreated!');

// Close the database connection
sqlite.close();
