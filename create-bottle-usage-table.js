/**
 * Script to create the bottle usage tracking tables
 */

import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import path from 'path';

// Get current file directory with ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Connect to the database
const dbPath = path.join(__dirname, 'pharma_lims.sqlite');
const db = new Database(dbPath);

// Create necessary tables if they don't exist
function createTables() {
  console.log('Creating bottle usage tracking tables...');
  
  // Create the bottle_usage table if it doesn't exist
  db.exec(`
    CREATE TABLE IF NOT EXISTS bottle_usage (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bottle_id INTEGER NOT NULL,
      request_id TEXT NOT NULL,
      usage_date TEXT NOT NULL,
      used_by TEXT NOT NULL,
      amount TEXT NOT NULL,
      purpose TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (bottle_id) REFERENCES chemical_bottles(id) ON DELETE CASCADE
    )
  `);
  console.log('bottle_usage table created or already exists');
  
  // Create the test_requests table if it doesn't exist
  db.exec(`
    CREATE TABLE IF NOT EXISTS test_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      requested_by INTEGER NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log('test_requests table created or already exists');
  
  // Check if the bottle_usage table exists before creating indexes
  const tableExists = db.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name='bottle_usage'
  `).get();
  
  if (tableExists) {
    // Create index on bottle_id for faster lookups
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_bottle_usage_bottle_id ON bottle_usage(bottle_id)
    `);
    
    // Create index on bottle_usage.request_id for faster lookups
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_bottle_usage_req_id ON bottle_usage(request_id)
    `);
    
    console.log('Indexes created successfully');
  }
  
  console.log('Bottle usage tracking tables created successfully');
}

// Execute the function
try {
  createTables();
  console.log('Operation completed successfully');
} catch (error) {
  console.error('Error creating tables:', error);
}

// Close the database connection
db.close();