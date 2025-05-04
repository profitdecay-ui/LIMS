import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

// Create a simple client to check queries and results
async function main() {
  try {
    // Connect to the database
    const client = await pool.connect();
    
    // Check the structure of the users table
    const tableResult = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'users'
      ORDER BY ordinal_position;
    `);
    
    console.log("Users table structure:");
    console.table(tableResult.rows);
    
    // Check if there's a direct query being made about isadmin
    try {
      console.log("Trying a direct query for isadmin column:");
      const testQuery = await client.query(`
        SELECT username, isadmin FROM users LIMIT 1;
      `);
      console.log("Result:", testQuery.rows);
    } catch (error) {
      console.error("Error with isadmin query:", error.message);
    }
    
    // Test querying for a user
    const userResult = await client.query(`
      SELECT * FROM users LIMIT 1;
    `);
    
    if (userResult.rows.length > 0) {
      console.log("Sample user data:");
      console.log(JSON.stringify(userResult.rows[0], null, 2));
    } else {
      console.log("No users found in the database");
    }
    
    // Check the session table
    const sessionTableResult = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'session'
      ORDER BY ordinal_position;
    `);
    
    console.log("Session table structure:");
    console.table(sessionTableResult.rows);
    
    // Sample session data
    const sessionResult = await client.query(`
      SELECT * FROM session LIMIT 1;
    `);
    
    if (sessionResult.rows.length > 0) {
      console.log("Sample session data:");
      console.log(JSON.stringify(sessionResult.rows[0], null, 2));
      
      // Check if session data contains references to isadmin
      const sessionData = sessionResult.rows[0].sess;
      console.log("Does session data contain 'isadmin'?", 
        JSON.stringify(sessionData).includes("isadmin"));
    } else {
      console.log("No session data found");
    }
    
    client.release();
  } catch (error) {
    console.error('Error in debugging script:', error);
  } finally {
    // Close the pool
    await pool.end();
  }
}

main();