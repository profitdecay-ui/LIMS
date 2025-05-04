// Add sample standards for testing
const sqlite = require('better-sqlite3')('./pharma_lims.sqlite');

function main() {
  try {
    // Check if we have any standards
    const standardCount = sqlite.prepare("SELECT COUNT(*) as count FROM standards").get();
    
    if (standardCount.count === 0) {
      console.log("Adding sample standards...");
      
      // Get admin user
      const adminUser = sqlite.prepare("SELECT id FROM users WHERE username = ?").get('admin');
      
      if (!adminUser) {
        console.log("Admin user not found, cannot add standards");
        return;
      }
      
      // Add sample standards
      const standardStmt = sqlite.prepare(`
        INSERT INTO standards (
          code, name, version, status, description, details, 
          requirements, created_by, effective_date, expiry_date
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      const now = new Date().toISOString();
      const nextYear = new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString();
      
      // Add a few standards
      standardStmt.run(
        'STD-001',
        'Azenat VBF Standard',
        '1.0',
        'active',
        'Quality standard for Azenat VBF',
        '<h2>Azenat VBF Standard Details</h2><p>This is a detailed description of the standard for Azenat VBF</p><ul><li>Requirement 1</li><li>Requirement 2</li></ul>',
        '1. Quality must meet USP requirements\n2. Testing should be performed according to SOP',
        adminUser.id,
        now,
        nextYear
      );
      
      standardStmt.run(
        'STD-002',
        'Vitamin C Standard',
        '1.0',
        'draft',
        'Quality standard for Vitamin C tablets',
        '<h2>Vitamin C Standard Details</h2><p>This is a detailed description of the standard for Vitamin C</p><ul><li>Requirement 1</li><li>Requirement 2</li></ul>',
        '1. Quality must meet USP requirements\n2. Testing should be performed according to SOP',
        adminUser.id,
        now,
        nextYear
      );
      
      standardStmt.run(
        'STD-003',
        'Omeprazole Standard',
        '1.0',
        'review',
        'Quality standard for Omeprazole capsules',
        '<h2>Omeprazole Standard Details</h2><p>This is a detailed description of the standard for Omeprazole</p><ul><li>Requirement 1</li><li>Requirement 2</li></ul>',
        '1. Quality must meet USP requirements\n2. Testing should be performed according to SOP',
        adminUser.id,
        now,
        nextYear
      );
      
      console.log("Sample standards added successfully");
    } else {
      console.log(`Found ${standardCount.count} existing standards`);
    }
    
    console.log("Sample data setup completed successfully");
    
  } catch (error) {
    console.error("Error adding sample data:", error);
  }
}

main();
