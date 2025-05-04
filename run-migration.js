import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import * as fs from 'fs';
import { sqlite } from './server/db-sqlite.js';

// Get directory path
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('Creating standards table...');
sqlite.exec(`
CREATE TABLE IF NOT EXISTS standards (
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
  approved_at TEXT
);
`);
console.log('Standards table created successfully. Migration complete.');