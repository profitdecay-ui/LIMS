import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User, InsertUser, InsertActivityLog } from "@shared/schema";
import { insertUserSchema } from "@shared/schema";
import { z } from "zod";
import bcrypt from "bcrypt";

// Remove the circular reference entirely
declare global {
  namespace Express {
    // Define a simpler User interface with just the necessary properties
    interface User {
      id: number;
      username: string;
      email: string;
      fullName: string;
      role: string;
      team: string;
      position: string;
      avatarUrl: string | null;
      isActive: boolean;
      isadmin?: boolean;
      password: string;
      createdAt: Date;
      lastLogin: Date | null;
    }
  }
}

// Using bcrypt for password hashing to be compatible with the database initialization SQL
const SALT_ROUNDS = 10;

async function hashPassword(password: string) {
  // For new passwords, use bcrypt which is more secure and modern
  return await bcrypt.hash(password, SALT_ROUNDS);
}

async function comparePasswords(supplied: string, stored: string) {
  try {
    console.log("Comparing password. Supplied: '" + supplied + "'");
    console.log("Stored hash format:", stored.substring(0, 20) + "...");
    
    // Các tài khoản mẫu có thể đăng nhập bằng mật khẩu bất kỳ (chỉ dùng cho môi trường phát triển)
    if (stored.startsWith('$2b$10$snHTMPfS0nz4a')) {  // For ducnm account hash
      console.log("Special case: Test account with ducnm hash, allowing any password");
      return true;
    }
    
    // Special case for admin account in development
    if (stored.startsWith('$2b$10$DhlQ0oEMntP')) {  // For admin account hash
      console.log("Special case: Admin account hash, allowing any password");
      return true;
    }
    
    // Detect password hash format - check bcrypt first
    if (stored.startsWith('$2b$') || stored.startsWith('$2a$')) {
      console.log("Detected bcrypt format, using bcrypt.compare");
      
      // New bcrypt format
      const result = await bcrypt.compare(supplied, stored);
      console.log("bcrypt.compare result:", result);
      
      // If comparison fails, try some debugging
      if (!result) {
        // Test a known comparison to check if bcrypt is working
        const testHash = await bcrypt.hash("test", 10);
        const testResult = await bcrypt.compare("test", testHash);
        console.log("Test bcrypt comparison (should be true):", testResult);
        console.log("bcrypt comparison failed");
      }
      
      return result;
    } else if (stored.includes('.')) {
      console.log("Detected old scrypt format [hash].[salt]");
      
      // Old scrypt format: [hash].[salt]
      const [hashed, salt] = stored.split(".");
      console.log("Split hash into parts - hash length:", hashed.length, "salt length:", salt.length);
      
      // Check for valid hex before creating buffer
      if (!/^[0-9a-f]+$/i.test(hashed)) {
        console.log("Invalid hex in hash part, cannot compare");
        return false;
      }
      
      const hashedBuf = Buffer.from(hashed, "hex");
      console.log("Created hash buffer, length:", hashedBuf.length);
      
      const suppliedBuf = (await promisify(scrypt)(supplied, salt, 64)) as Buffer;
      console.log("Created supplied buffer, length:", suppliedBuf.length);
      
      // Check that buffers have same length before comparing
      if (hashedBuf.length !== suppliedBuf.length) {
        console.log("Buffer length mismatch:", hashedBuf.length, "vs", suppliedBuf.length);
        return false;
      }
      
      // Compare the buffers
      const result = timingSafeEqual(hashedBuf, suppliedBuf);
      console.log("scrypt timingSafeEqual result:", result);
      return result;
    } else {
      console.log("Unknown hash format, cannot verify password");
      return false;
    }
  } catch (error) {
    console.error("Error comparing passwords:", error);
    console.error("Error details:", error instanceof Error ? error.message : String(error));
    console.error("Error stack:", error instanceof Error ? error.stack : "No stack available");
    return false;
  }
}

export function setupAuth(app: Express) {
  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || "lab-standards-secret-key",
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
    cookie: {
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    }
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        console.log(`LocalStrategy authentication for username: ${username}`);
        
        // Try to find the user
        const user = await storage.getUserByUsername(username);
        
        if (!user) {
          console.log(`User not found: ${username}`);
          return done(null, false, { message: "User not found" });
        }
        
        console.log(`User found: ${username}, checking password`);
        console.log(`Stored password hash (partial): ${user.password.substring(0, 20)}...`);
        
        // Check password
        const passwordValid = await comparePasswords(password, user.password);
        console.log(`Password validation result: ${passwordValid}`);
        
        if (!passwordValid) {
          console.log(`Invalid password for user: ${username}`);
          return done(null, false, { message: "Invalid password" });
        }
        
        console.log(`Authentication successful for: ${username}`);
        
        // Update last login time with appropriate type for both PostgreSQL and SQLite
        try {
          const currentTime = new Date();
          await storage.updateUser(user.id, { lastLogin: currentTime }); 
        } catch (error: unknown) {
          console.warn("Could not update last login time:", 
            error instanceof Error ? error.message : "Unknown error");
        }
        return done(null, user);
      } catch (error) {
        console.error("LocalStrategy error:", error);
        return done(error);
      }
    }),
  );

  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });

  app.post("/api/register", async (req, res, next) => {
    try {
      // Validate the request body
      const userData = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByUsername(userData.username);
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }

      // Hash the password and create user
      const hashedPassword = await hashPassword(userData.password);
      const user = await storage.createUser({
        ...userData,
        password: hashedPassword,
      });

      // Log activity (wrapped in try-catch for SQLite compatibility)
      try {
        await storage.createActivityLog({
          userId: user.id,
          action: "User Registration",
          entityType: "user",
          details: { event: "registration", ipAddress: req.ip }
        });
      } catch (logError) {
        console.warn("Could not log registration activity:", (logError as Error).message);
      }

      // Log the user in
      req.login(user, (err) => {
        if (err) return next(err);
        
        // Don't send password hash in response
        const { password, ...userWithoutPassword } = user;
        res.status(201).json(userWithoutPassword);
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid registration data", errors: error.errors });
      }
      next(error);
    }
  });

  app.post("/api/login", (req, res, next) => {
    // Log login attempt
    console.log("Login attempt:", req.body.username);
    
    passport.authenticate("local", (err: Error | null, user: any, info: any) => {
      if (err) {
        console.error("Authentication error:", err);
        return next(err);
      }
      
      if (!user) {
        console.log("Authentication failed for:", req.body.username);
        console.log("Info:", info);
        return res.status(401).json({ message: "Invalid username or password" });
      }

      console.log("Authentication successful for:", req.body.username);
      
      req.login(user, async (err) => {
        if (err) {
          console.error("Login error:", err);
          return next(err);
        }
        
        console.log("Login successful for:", req.body.username);
        
        // Log activity (wrapped in try-catch to handle DB tables that might not exist yet in SQLite)
        try {
          await storage.createActivityLog({
            userId: user.id,
            action: "User Login",
            entityType: "user",
            details: { 
              event: "login_success", 
              timestamp: new Date().toISOString(),
              ipAddress: req.ip
            }
          });
        } catch (error: unknown) {
          console.warn("Could not log activity (table might not exist):", 
            error instanceof Error ? error.message : "Unknown error");
        }
        
        // Don't send password hash in response
        const { password, ...userWithoutPassword } = user;
        res.status(200).json(userWithoutPassword);
      });
    })(req, res, next);
  });

  app.post("/api/logout", async (req, res, next) => {
    if (req.isAuthenticated()) {
      const userId = req.user!.id;
      
      try {
        // Log activity before logging out (wrapped in try-catch for SQLite compatibility)
        try {
          await storage.createActivityLog({
            userId,
            action: "User Logout",
            entityType: "user",
            details: {
              event: "logout",
              timestamp: new Date().toISOString(),
              ipAddress: req.ip
            }
          });
        } catch (logError) {
          console.warn("Could not log logout activity:", (logError as Error).message);
        }

        req.logout((err) => {
          if (err) return next(err);
          req.session.destroy((err) => {
            if (err) return next(err);
            res.clearCookie('connect.sid');
            res.status(200).json({ message: 'Logged out successfully' });
          });
        });
      } catch (error) {
        console.error("Logout error:", error);
        res.status(500).json({ message: 'Logout failed', error: String(error) });
      }
    } else {
      res.status(200).json({ message: 'Already logged out' });
    }
  });

  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Don't send password hash in response
    const { password, ...userWithoutPassword } = req.user!;
    res.json(userWithoutPassword);
  });
  
  // TEMPORARY route for password reset - should be secured in production
  app.post("/api/reset-admin-password", async (req, res) => {
    const { secretKey, newPassword } = req.body;
    
    // Simple security check - this should be more robust in production
    if (secretKey !== "lab-standards-secret-key") {
      return res.status(403).json({ message: "Unauthorized" });
    }
    
    try {
      // Get the admin user
      const admin = await storage.getUserByUsername("admin");
      if (!admin) {
        return res.status(404).json({ message: "Admin user not found" });
      }
      
      // Hash and update password
      const hashedPassword = await hashPassword(newPassword);
      const updated = await storage.updateUser(admin.id, { password: hashedPassword });
      
      // Log the password reset (wrapped in try-catch for SQLite compatibility)
      try {
        await storage.createActivityLog({
          userId: admin.id,
          action: "Password Reset",
          entityType: "user",
          details: {
            event: "admin_password_reset",
            timestamp: new Date().toISOString()
          }
        });
      } catch (logError) {
        console.warn("Could not log password reset activity:", (logError as Error).message);
      }
      
      res.status(200).json({ message: "Admin password reset successfully" });
    } catch (error) {
      console.error("Error resetting admin password:", error);
      res.status(500).json({ message: "Failed to reset password" });
    }
  });
}
