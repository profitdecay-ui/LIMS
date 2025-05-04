const bcrypt = require('bcrypt');
const sqlite = require('better-sqlite3')('./pharma_lims.sqlite');

async function createUser() {
  try {
    // Check if users table exists
    const tableCheck = sqlite.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='users'`).get();
    if (!tableCheck) {
      console.log('Users table does not exist, creating it...');
      
      // Create users table if it doesn't exist
      sqlite.exec(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT NOT NULL UNIQUE,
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
      console.log('Users table created');
    }
    
    // Check if admin user already exists
    const existingUser = sqlite.prepare('SELECT * FROM users WHERE username = ?').get('admin');
    if (existingUser) {
      console.log('Admin user already exists, skipping creation');
      return;
    }
    
    // Hash the password
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    // Create admin user
    const stmt = sqlite.prepare(`
      INSERT INTO users (username, email, fullName, role, team, position, password, isActive, isadmin, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const now = new Date().toISOString();
    const result = stmt.run(
      'admin', 
      'admin@example.com', 
      'Admin User', 
      'admin', 
      'Management', 
      'Administrator', 
      hashedPassword, 
      1,
      1, 
      now
    );
    
    console.log('Admin user created successfully with ID:', result.lastInsertRowid);
    
    // Create a test standard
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
    
    // Add a test standard
    const newUserId = result.lastInsertRowid;
    const standardStmt = sqlite.prepare(`
      INSERT INTO standards (code, name, version, status, description, details, createdBy, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const standardResult = standardStmt.run(
      'STD-001', 
      'Test Standard', 
      '1.0', 
      'active',
      'This is a test standard description',
      '<p>This is the detailed content of the standard</p><ul><li>Test requirement 1</li><li>Test requirement 2</li></ul>',
      newUserId,
      now
    );
    
    console.log('Test standard created with ID:', standardResult.lastInsertRowid);
    
  } catch (error) {
    console.error('Error creating admin user:', error);
  }
}

createUser();
