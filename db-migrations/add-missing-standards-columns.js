import Database from 'better-sqlite3';
const sqlite = new Database('./data/pharma_lims.sqlite');

console.log('Checking if standards table exists...');
// Check if standards table exists
const tableExists = sqlite.prepare(`
  SELECT COUNT(*) as count FROM sqlite_master 
  WHERE type='table' AND name='standards'
`).get();

// Create standards table if it doesn't exist
if (!tableExists.count) {
  console.log('Creating standards table...');
  sqlite.exec(`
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
} else {
  console.log('Standards table already exists, checking for missing columns...');
  
  // Check if formulation_ids column exists
  const formulation_ids_check = sqlite.prepare(`
    SELECT COUNT(*) as count FROM pragma_table_info('standards') 
    WHERE name = 'formulation_ids'
  `).get();

  // Add formulation_ids column if it doesn't exist
  if (!formulation_ids_check.count) {
    console.log('Adding formulation_ids column...');
    sqlite.exec(`ALTER TABLE standards ADD COLUMN formulation_ids TEXT;`);
  } else {
    console.log('formulation_ids column already exists');
  }

  // Check if requirements column exists
  const requirements_check = sqlite.prepare(`
    SELECT COUNT(*) as count FROM pragma_table_info('standards') 
    WHERE name = 'requirements'
  `).get();

  // Add requirements column if it doesn't exist
  if (!requirements_check.count) {
    console.log('Adding requirements column...');
    sqlite.exec(`ALTER TABLE standards ADD COLUMN requirements TEXT;`);
  } else {
    console.log('requirements column already exists');
  }
}

console.log('Migration completed successfully.');