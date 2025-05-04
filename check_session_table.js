import pg from 'pg';
import connectPg from 'connect-pg-simple';
import session from 'express-session';

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

// Create PostgreSQL session store
const PostgresSessionStore = connectPg(session);

async function main() {
  try {
    console.log("=== Session Store Compatibility Check ===");
    
    // Check the session store configuration
    const sessionStore = new PostgresSessionStore({
      pool,
      createTableIfMissing: true
    });
    
    console.log("Session store initialized");
    
    // Display users view structure
    const usersViewResult = await pool.query("SELECT * FROM users_with_isadmin LIMIT 1");
    if (usersViewResult.rows.length > 0) {
      console.log("\nUsers view structure:");
      console.log(Object.keys(usersViewResult.rows[0]));
      
      const firstUser = usersViewResult.rows[0];
      console.log("\nFirst user from view (with isadmin):");
      console.log(firstUser);
      
      // Simulate a Passport.js user session lookup
      console.log("\nSimulating passport.deserializeUser...");
      
      // This is the part where Passport would normally look up a user by ID from the session
      // It needs to be able to access the user with isadmin column properly
      const userId = firstUser.id;
      console.log(`Looking up user ID: ${userId}`);
      
      // In our real app, this would be done by DatabaseStorage.getUser method
      const userResult = await pool.query('SELECT * FROM users_with_isadmin WHERE id = $1', [userId]);
      if (userResult.rows.length > 0) {
        console.log("✅ User successfully retrieved with isadmin column");
        console.log({
          id: userResult.rows[0].id,
          username: userResult.rows[0].username,
          role: userResult.rows[0].role,
          isadmin: userResult.rows[0].isadmin
        });
      } else {
        console.log("❌ Failed to retrieve user from view");
      }
      
      // Check a session
      console.log("\nChecking for existing sessions...");
      const sessionsResult = await pool.query("SELECT * FROM session LIMIT 1");
      
      if (sessionsResult.rows.length > 0) {
        const sessionRow = sessionsResult.rows[0];
        console.log("Found session:", sessionRow.sid);
        
        // Parse the session data - handle both string and object formats
        let sessionData;
        try {
          // If it's already an object
          if (typeof sessionRow.sess === 'object') {
            sessionData = sessionRow.sess;
          } else {
            // If it's a JSON string
            sessionData = JSON.parse(sessionRow.sess);
          }
          console.log("Session data:", sessionData);
        } catch (error) {
          console.log("Session data format:", typeof sessionRow.sess);
          console.log("Unable to parse session data, showing raw content:");
          console.log(sessionRow.sess);
        }
        
        // Extract user ID from session data, handle different formats
        let sessionUserId;
        
        try {
          if (sessionData && sessionData.passport && sessionData.passport.user) {
            sessionUserId = sessionData.passport.user;
          } else if (sessionRow && sessionRow.sess && typeof sessionRow.sess === 'string') {
            // Try to extract user ID using regex if the session data is a string
            const userIdMatch = sessionRow.sess.match(/passport.*?user.*?(\d+)/);
            if (userIdMatch && userIdMatch[1]) {
              sessionUserId = parseInt(userIdMatch[1], 10);
            }
          }
          
          if (sessionUserId) {
            console.log(`Session references user ID: ${sessionUserId}`);
            
            // Look up this user to verify we can find them with our view
            const userResult = await pool.query('SELECT * FROM users_with_isadmin WHERE id = $1', [sessionUserId]);
            if (userResult.rows.length > 0) {
              console.log("✅ Session's user successfully retrieved with isadmin column");
              console.log({
                id: userResult.rows[0].id,
                username: userResult.rows[0].username,
                role: userResult.rows[0].role,
                isadmin: userResult.rows[0].isadmin
              });
            } else {
              console.log("❌ Failed to retrieve session's user from view");
            }
          } else {
            console.log("Session does not contain a readable user reference");
          }
        } catch (error) {
          console.error("Error processing session data:", error);
        }
      } else {
        console.log("No existing sessions found");
      }
    } else {
      console.log("❌ No users found in users_with_isadmin view");
    }
    
    console.log("\n=== Test complete ===");
    pool.end();
  } catch (error) {
    console.error('Error in session store check:', error);
    pool.end();
  }
}

main();