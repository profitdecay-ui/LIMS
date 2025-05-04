import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

async function main() {
  try {
    // Connect to the database
    const client = await pool.connect();
    
    // Create a view that adds isadmin column (aliased from the role='admin' check)
    console.log("Creating view with isadmin column...");
    await client.query(`
      DROP VIEW IF EXISTS users_with_isadmin;
      CREATE VIEW users_with_isadmin AS
      SELECT *, 
             CASE WHEN role = 'admin' THEN true ELSE false END as isadmin
      FROM users;
    `);
    
    // Test the view
    const viewResult = await client.query(`
      SELECT username, role, isadmin FROM users_with_isadmin LIMIT 5;
    `);
    
    console.log("Users view with isadmin column:");
    console.table(viewResult.rows);
    
    // Let's try to create a trigger to make the view updatable
    console.log("Setting up an updatable view with trigger...");
    
    // Drop the existing view 
    await client.query(`DROP VIEW IF EXISTS users_with_isadmin;`);
    
    // Create the updatable view
    await client.query(`
      CREATE VIEW users_with_isadmin AS
      SELECT *, 
             CASE WHEN role = 'admin' THEN true ELSE false END as isadmin
      FROM users;
    `);
    
    // Create a function for the trigger
    await client.query(`
      CREATE OR REPLACE FUNCTION update_users_isadmin()
      RETURNS TRIGGER AS $$
      BEGIN
        IF NEW.isadmin = true THEN
          NEW.role := 'admin';
        ELSE
          IF OLD.role = 'admin' THEN
            NEW.role := 'user';
          END IF;
        END IF;
        
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);
    
    // Create the trigger
    await client.query(`
      CREATE TRIGGER users_isadmin_trigger
      INSTEAD OF UPDATE ON users_with_isadmin
      FOR EACH ROW EXECUTE FUNCTION update_users_isadmin();
    `);
    
    console.log("View and trigger created successfully.");
    console.log("Now you can query 'isadmin' from the users_with_isadmin view.");
    
    client.release();
  } catch (error) {
    console.error('Error applying fix:', error);
  } finally {
    // Close the pool
    await pool.end();
  }
}

main();