import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import * as fs from 'fs';
import Database from 'better-sqlite3';

// Get directory path
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Database path
const dataDir = join(__dirname, '..', 'data');
const dbPath = join(dataDir, 'pharma_lims.sqlite');
console.log(`Using SQLite database at: ${dbPath}`);

async function main() {
  try {
    console.log('Starting migration: Add batch_type column to production_batches table');
    
    // Create database connection
    const db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    
    // Check if production_batches table exists
    const tableExists = db.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='production_batches'"
    ).get();
    
    if (!tableExists) {
      console.log('Creating production_batches table');
      db.exec(`
        CREATE TABLE IF NOT EXISTS production_batches (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          batch_number TEXT UNIQUE NOT NULL,
          formulation_id INTEGER NOT NULL,
          batch_type TEXT NOT NULL DEFAULT 'production',
          production_date TEXT NOT NULL,
          expiry_date TEXT,
          quantity REAL NOT NULL,
          unit TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          manufacturing_site TEXT,
          notes TEXT,
          created_by INTEGER NOT NULL,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
      `);
      console.log('Created production_batches table with batch_type column');
    } else {
      // Check if batch_type column exists
      const hasColumn = db.prepare(`PRAGMA table_info(production_batches)`).all()
        .some(col => col.name === 'batch_type');
      
      if (!hasColumn) {
        console.log('Adding batch_type column to production_batches table');
        db.exec(`ALTER TABLE production_batches ADD COLUMN batch_type TEXT NOT NULL DEFAULT 'production';`);
        console.log('Added batch_type column to production_batches table');
      } else {
        console.log('batch_type column already exists');
      }
    }
    
    db.close();
    console.log('Migration completed successfully');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

main();