
import 'dotenv/config';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
const { Pool } = pg;

// Get directory path in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Comment out environment variable checks to allow using SQLite instead
// const essentialVars = ['PGHOST', 'PGUSER', 'PGPASSWORD', 'PGDATABASE'];
// const missingVars = essentialVars.filter(v => !process.env[v]);
// if (missingVars.length > 0) {
//   throw new Error(`Missing essential database environment variables: ${missingVars.join(', ')}`);
// }

// Set default environment variables for development if not present
process.env.PGHOST = process.env.PGHOST || 'localhost';
process.env.PGPORT = process.env.PGPORT || '5432'; 
process.env.PGDATABASE = process.env.PGDATABASE || 'postgres';
process.env.PGUSER = process.env.PGUSER || 'postgres';
process.env.PGPASSWORD = process.env.PGPASSWORD || 'postgres';

// Database connection for direct pool access (for session store)
console.log('DB Connection Info:', {
  host: process.env.PGHOST,
  port: process.env.PGPORT,
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  ssl: process.env.PGHOST?.includes('.neon.tech')
});

export const pool = new Pool({
  host: process.env.PGHOST,
  port: parseInt(process.env.PGPORT || '5432'),
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  ssl: process.env.PGHOST?.includes('.neon.tech') ? { rejectUnauthorized: false } : false
});

// Database connection for Drizzle ORM
import { drizzle } from 'drizzle-orm/node-postgres';
export const db = drizzle(pool);

// Function to initialize database
export async function initializeDatabase() {
  try {
    // Test connection
    await pool.query('SELECT NOW()');
    console.log('Database connected successfully');
    
    // Check if tables exist
    const checkResult = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'users'
      ) as exists
    `);
    
    if (checkResult.rows[0].exists) {
      console.log('Database already initialized, skipping initialization');
      return;
    }
    
    // Run initialization script if tables don't exist
    console.log('Initializing database with schema');
    
    // Create users table and add admin user
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        "fullName" VARCHAR(100) NOT NULL,
        role VARCHAR(50) NOT NULL,
        team VARCHAR(100) NOT NULL DEFAULT '',
        position VARCHAR(100) NOT NULL DEFAULT '',
        "avatarUrl" VARCHAR(255),
        "isActive" BOOLEAN DEFAULT TRUE,
        password VARCHAR(100) NOT NULL,
        "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        "lastLogin" TIMESTAMP
      );
      
      -- Insert initial admin user with bcrypt hashed password 'admin123'
      INSERT INTO users (username, email, "fullName", role, team, position, password)
      VALUES ('admin', 'admin@example.com', 'Admin User', 'admin', 'management', 'admin', 
              '$2b$10$3euPcmQFCiblsZeEu5s7p.8unqFRGtpUC9yUZYpS/Qex0Z5gGP5fW')
      ON CONFLICT (username) DO NOTHING;
    `);
    
    console.log('Database initialized successfully with PostgreSQL');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
}
