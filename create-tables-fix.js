// Script to create the missing tables in SQLite

import sqlite3 from 'better-sqlite3';
import { fileURLToPath } from 'url';
import path from 'path';

// Get current directory path in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Path to database in root directory
const dbPath = path.join(__dirname, 'pharma_lims.sqlite');

// Connect to database
const db = sqlite3(dbPath);

// Enable WAL mode for transaction logging
db.pragma('journal_mode = WAL');

// Function to check if a table exists
function tableExists(tableName) {
  const result = db.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name=?
  `).get(tableName);
  
  return !!result;
}

function createMissingTables() {
  console.log('Checking for missing tables...');
  
  // Create chemicals table if it doesn't exist
  if (!tableExists('chemicals')) {
    console.log('Creating chemicals table...');
    db.exec(`
      CREATE TABLE IF NOT EXISTS chemicals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        stt TEXT,
        name TEXT NOT NULL,
        code TEXT NOT NULL,
        entry_date DATE,
        specification TEXT,
        origin TEXT,
        batch_number TEXT,
        concentration TEXT,
        expiry_date DATE,
        delivery_person TEXT,
        receiver TEXT,
        bottle_number TEXT,
        open_date DATE,
        opener TEXT,
        note TEXT,
        sub_code TEXT,
        total_in_month TEXT,
        inventory TEXT,
        storage_condition TEXT,
        cas_number TEXT,
        purity REAL,
        status TEXT NOT NULL DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_by INTEGER NOT NULL DEFAULT 1
      )
    `);
  }
  
  // Create reference_standards table if it doesn't exist
  if (!tableExists('reference_standards')) {
    console.log('Creating reference_standards table...');
    db.exec(`
      CREATE TABLE IF NOT EXISTS reference_standards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        code TEXT NOT NULL,
        type TEXT NOT NULL DEFAULT 'primary',
        purity TEXT,
        lot_number TEXT,
        received_date DATE,
        issue_date DATE,
        exp_months INTEGER,
        expiration TEXT,
        expiry_date DATE,
        manufacturer TEXT,
        supplier TEXT,
        origin_country TEXT,
        certificate_url TEXT,
        document_number TEXT,
        quantity REAL,
        unit TEXT,
        standard_type TEXT,
        content_level TEXT,
        open_date DATE,
        location TEXT,
        note TEXT,
        status TEXT NOT NULL DEFAULT 'active',
        storage_condition TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_by INTEGER NOT NULL DEFAULT 1
      )
    `);
  }
  
  // Create equipment table if it doesn't exist
  if (!tableExists('equipment')) {
    console.log('Creating equipment table...');
    db.exec(`
      CREATE TABLE IF NOT EXISTS equipment (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        stt TEXT,
        name TEXT NOT NULL,
        code TEXT NOT NULL,
        calibration_frequency INTEGER,
        pressure_calib_frequency INTEGER,
        safety_check_frequency INTEGER,
        maintenance_frequency INTEGER,
        qualification_frequency INTEGER,
        pq_frequency INTEGER,
        january_schedule TEXT,
        february_schedule TEXT,
        march_schedule TEXT,
        april_schedule TEXT,
        may_schedule TEXT,
        june_schedule TEXT,
        july_schedule TEXT,
        august_schedule TEXT,
        september_schedule TEXT,
        october_schedule TEXT,
        november_schedule TEXT,
        december_schedule TEXT,
        is_outsourced BOOLEAN,
        responsible_person TEXT,
        calibration_date DATE,
        pressure_calib_date DATE,
        safety_check_date DATE,
        maintenance_date DATE,
        maintenance_frequency_months INTEGER,
        qualification_date DATE,
        note TEXT,
        status TEXT NOT NULL DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_by INTEGER NOT NULL DEFAULT 1
      )
    `);
  }
  
  // Create chemical_bottles table if it doesn't exist
  if (!tableExists('chemical_bottles')) {
    console.log('Creating chemical_bottles table...');
    db.exec(`
      CREATE TABLE IF NOT EXISTS chemical_bottles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        chemical_id INTEGER NOT NULL,
        bottle_number TEXT,
        batch_number TEXT,
        entry_date DATE,
        expiry_date DATE,
        open_date DATE,
        opener TEXT,
        delivery_person TEXT,
        receiver TEXT,
        note TEXT,
        status TEXT NOT NULL DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_by INTEGER NOT NULL DEFAULT 1,
        FOREIGN KEY (chemical_id) REFERENCES chemicals(id) ON DELETE CASCADE
      )
    `);
  }
  
  // Create inventory_assignments table if it doesn't exist
  if (!tableExists('inventory_assignments')) {
    console.log('Creating inventory_assignments table...');
    db.exec(`
      CREATE TABLE IF NOT EXISTS inventory_assignments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        section_type TEXT NOT NULL,
        assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_by INTEGER NOT NULL DEFAULT 1,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE(user_id, section_type)
      )
    `);
  }
  
  console.log('Table creation completed.');
}

// Execute the function to create missing tables
createMissingTables();

// Close the database connection
db.close();