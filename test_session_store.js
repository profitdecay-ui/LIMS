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
    // Initialize session store with PostgreSQL
    const sessionStore = new PostgresSessionStore({
      pool, 
      createTableIfMissing: true
    });
    
    console.log("Session store initialized");
    
    // Load a session
    const sid = "XtMxxkz-ZVQfcV3nNqejLO0FV7CECaL1"; // Use an existing session ID from your logs
    
    sessionStore.get(sid, (err, session) => {
      if (err) {
        console.error("Error getting session:", err);
      } else if (!session) {
        console.log("No session found");
      } else {
        console.log("Session loaded successfully:", session);
        
        // Try to load the user referenced by the session
        if (session.passport && session.passport.user) {
          const userId = session.passport.user;
          console.log("Attempting to load user ID:", userId);
          
          pool.query(`SELECT * FROM users_with_isadmin WHERE id = $1`, [userId])
            .then(result => {
              if (result.rows.length > 0) {
                console.log("User loaded successfully with isadmin fix:", result.rows[0]);
              } else {
                console.log("No user found with ID:", userId);
              }
              
              // Close connections
              pool.end();
            })
            .catch(error => {
              console.error("Error loading user:", error);
              pool.end();
            });
        } else {
          console.log("No user ID in session");
          pool.end();
        }
      }
    });
  } catch (error) {
    console.error('Error in test session script:', error);
    pool.end();
  }
}

main();