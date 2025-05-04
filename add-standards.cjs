// Add sample standards for testing
const sqlite = require('better-sqlite3')('./pharma_lims.sqlite');

function main() {
  try {
    // Create products if none exist
    const productCount = sqlite.prepare("SELECT COUNT(*) as count FROM products").get();
    
    if (productCount.count === 0) {
      console.log("Adding sample products...");
      
      // Get admin user
      const adminUser = sqlite.prepare("SELECT id FROM users WHERE username = ?").get('admin');
      
      if (!adminUser) {
        console.log("Admin user not found, cannot add products");
        return;
      }
      
      // Add sample products
      const productStmt = sqlite.prepare(`
        INSERT INTO products (code, name, description, dosageForm, status, createdBy)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      productStmt.run('P001', 'Azenat VBF', 'An antihistamine medication', 'Tablet', 'active', adminUser.id);
      productStmt.run('P002', 'Acetaminophen', 'A pain reliever and fever reducer', 'Tablet', 'active', adminUser.id);
      productStmt.run('P003', 'Omeprazole', 'Used to treat acid reflux', 'Capsule', 'active', adminUser.id);
      
      console.log("Sample products added successfully");
    } else {
      console.log(`Found ${productCount.count} existing products`);
    }
    
    // Add standards if none exist
    const standardCount = sqlite.prepare("SELECT COUNT(*) as count FROM standards").get();
    
    if (standardCount.count === 0) {
      console.log("Adding sample standards...");
      
      // Get products
      const products = sqlite.prepare("SELECT id, code, name FROM products").all();
      
      if (products.length === 0) {
        console.log("No products found, cannot add standards");
        return;
      }
      
      // Get admin user
      const adminUser = sqlite.prepare("SELECT id FROM users WHERE username = ?").get('admin');
      
      if (!adminUser) {
        console.log("Admin user not found, cannot add standards");
        return;
      }
      
      // Add sample standards
      const standardStmt = sqlite.prepare(`
        INSERT INTO standards (
          code, name, version, productId, status, description, details, 
          requirements, createdBy, effectiveDate, expiryDate, createdAt
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      const now = new Date().toISOString();
      const nextYear = new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString();
      
      // Add standards for each product
      products.forEach((product, index) => {
        standardStmt.run(
          `STD-${product.code}`,
          `${product.name} Standard`,
          '1.0',
          product.id,
          index === 0 ? 'active' : (index === 1 ? 'draft' : 'review'),
          `Quality standard for ${product.name}`,
          `<h2>${product.name} Standard Details</h2><p>This is a detailed description of the standard for ${product.name}</p><ul><li>Requirement 1</li><li>Requirement 2</li></ul>`,
          `1. Quality must meet USP requirements\n2. Testing should be performed according to SOP`,
          adminUser.id,
          now,
          nextYear,
          now
        );
      });
      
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
