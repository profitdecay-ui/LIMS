import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import * as fs from 'fs';
import Database from 'better-sqlite3';

// Get directory path
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Path to database
const dataDir = join(__dirname, 'data');
const dbPath = join(dataDir, 'pharmacy-lab.db');

console.log('Database path:', dbPath);

// Ensure data directory exists
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
  console.log(`Created data directory at ${dataDir}`);
}

// Check if database file exists
if (!fs.existsSync(dbPath)) {
  console.log(`Database file does not exist at ${dbPath}`);
} else {
  console.log(`Database file exists at ${dbPath}`);
}

// Create database connection
const db = new Database(dbPath);

console.log('Creating standards table...');
db.exec(`
CREATE TABLE IF NOT EXISTS standards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  version TEXT NOT NULL,
  product_id INTEGER,
  formulation_id INTEGER,
  formulation_ids TEXT,
  effective_date TEXT,
  expiry_date TEXT,
  description TEXT,
  details TEXT,
  requirements TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  created_by INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  approved_by INTEGER,
  approved_at TEXT
);
`);
console.log('Standards table created successfully.');

// Check if the table was created
const tableExists = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='standards'").get();
console.log('Table exists check:', tableExists);

// Show all tables in the database for reference
console.log('All tables in the database:');
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
tables.forEach(table => console.log(' - ' + table.name));

// Close the database connection
db.close();