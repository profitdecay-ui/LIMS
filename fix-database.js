// Fix database script for testing standards
const sqlite = require('better-sqlite3')('./pharma_lims.sqlite');
const bcrypt = require('bcrypt');

async function main() {
  try {
    // Setup users table if not exists
    const hasUsersTable = sqlite.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='users'`).get();
    
    if (!hasUsersTable) {
      console.log("Creating users table...");
      sqlite.exec(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT UNIQUE NOT NULL,
          email TEXT NOT NULL,
          fullName TEXT NOT NULL,
          role TEXT NOT NULL,
          team TEXT,
          position TEXT,
          avatarUrl TEXT,
          isActive INTEGER DEFAULT 1,
          isadmin INTEGER DEFAULT 0,
          password TEXT NOT NULL,
          createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
          lastLogin TEXT
        )
      `);
    }
    
    // Create products table if not exists
    const hasProductsTable = sqlite.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='products'`).get();
    
    if (!hasProductsTable) {
      console.log("Creating products table...");
      sqlite.exec(`
        CREATE TABLE IF NOT EXISTS products (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          code TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL,
          description TEXT,
          category TEXT,
          type TEXT,
          status TEXT DEFAULT 'active',
          createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
          updatedAt TEXT
        )
      `);
      
      // Add a sample product
      console.log("Adding sample product...");
      sqlite.prepare(`
        INSERT INTO products (code, name, description, category, type, status)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run('P001', 'Test Product', 'A sample product for testing', 'Drug', 'Tablet', 'active');
    }
    
    // Check if admin user exists
    const adminExists = sqlite.prepare(`SELECT id FROM users WHERE username = ?`).get('admin');
    
    if (!adminExists) {
      console.log("Creating admin user...");
      const hashedPassword = await bcrypt.hash('password123', 10);
      
      sqlite.prepare(`
        INSERT INTO users (username, email, fullName, role, team, position, password, isActive, isadmin)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        'admin',
        'admin@example.com',
        'Admin User',
        'admin',
        'Quality Control',
        'Administrator',
        hashedPassword,
        1,
        1
      );
      
      console.log("Admin user created successfully");
    } else {
      console.log("Admin user already exists");
    }
    
    // Check standards table
    const hasStandardsTable = sqlite.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='standards'`).get();
    
    if (!hasStandardsTable) {
      console.log("Creating standards table...");
      sqlite.exec(`
        CREATE TABLE IF NOT EXISTS standards (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          code TEXT NOT NULL,
          name TEXT NOT NULL,
          version TEXT NOT NULL,
          productId INTEGER,
          status TEXT DEFAULT 'draft',
          description TEXT,
          details TEXT,
          requirements TEXT,
          effectiveDate TEXT,
          expiryDate TEXT,
          createdBy INTEGER NOT NULL,
          createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
          approvedBy INTEGER,
          approvedAt TEXT,
          FOREIGN KEY (productId) REFERENCES products(id),
          FOREIGN KEY (createdBy) REFERENCES users(id),
          FOREIGN KEY (approvedBy) REFERENCES users(id)
        )
      `);
    }
    
    // Check if we have any standards
    const standardsCount = sqlite.prepare(`SELECT COUNT(*) as count FROM standards`).get();
    
    if (!standardsCount || standardsCount.count === 0) {
      console.log("Adding sample standards...");
      
      // Get admin user ID
      const adminUser = sqlite.prepare(`SELECT id FROM users WHERE username = ?`).get('admin');
      const productId = sqlite.prepare(`SELECT id FROM products WHERE code = ?`).get('P001');
      
      if (adminUser && productId) {
        // Add a sample standard
        sqlite.prepare(`
          INSERT INTO standards (
            code, name, version, productId, status, description, details, 
            createdBy, effectiveDate, expiryDate
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          'STD-001',
          'Test Standard',
          '1.0',
          productId.id,
          'active',
          'This is a test standard for demonstration purposes',
          '<h2>Standard Details</h2><p>This is a detailed description of the standard</p><ul><li>Requirement 1</li><li>Requirement 2</li></ul>',
          adminUser.id,
          new Date().toISOString(),
          new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString()
        );
        
        // Add another standard
        sqlite.prepare(`
          INSERT INTO standards (
            code, name, version, productId, status, description, details, 
            createdBy, effectiveDate, expiryDate
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          'STD-002',
          'Sample Quality Standard',
          '1.1',
          productId.id,
          'draft',
          'A draft standard for quality control testing',
          '<h2>Quality Requirements</h2><p>This standard defines quality requirements for testing</p><ol><li>Test protocol</li><li>Acceptance criteria</li><li>Reporting requirements</li></ol>',
          adminUser.id,
          null,
          null
        );
        
        console.log("Sample standards added successfully");
      } else {
        console.log("Could not find admin user or product to create standards");
      }
    } else {
      console.log(`Found ${standardsCount.count} existing standards`);
    }
    
    console.log("Database fix completed successfully");
    
  } catch (error) {
    console.error("Error fixing database:", error);
  }
}

main();
