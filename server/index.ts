import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { startPythonNlpApi } from "./routes-python-nlp";
// Use SQLite database only instead of PostgreSQL due to connection issues
import { initializeDatabase } from "./db-sqlite";
import "dotenv/config";

const app = express();

// Add CORS middleware at the top
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

app.use(express.json({
  verify: (req, res, buf, encoding) => {
    try {
      JSON.parse(buf.toString(encoding as BufferEncoding));
    } catch (e) {
      res.status(400).json({ message: 'Invalid JSON in request body' });
      throw new Error('Invalid JSON');
    }
  }
}));
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  // Create server right away to respond to requests faster
  const server = await registerRoutes(app);
  
  // Start Python NLP API in the background for backward compatibility
  startPythonNlpApi();
  
  // Log that we're using JavaScript regex-based document analysis
  console.log("JavaScript document analysis is ready (replaced Python NLP)");
  
  // Start DB initialization in parallel
  initializeDatabase()
    .then(() => log("Database initialized successfully"))
    .catch(error => log(`Error initializing database: ${error}`, "error"));

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // Try to serve on port 5000 first, but fallback to other ports if needed
  // this serves both the API and the client.
  // For Replit, port 5000 is preferred to pass the workflow check
  const preferredPort = 5000;
  const alternatePorts = [3000, 3001, 8080, 8000];
  let currentPortIndex = -1;
  
  function tryListen(port: number) {
    server.listen({
      port,
      host: "0.0.0.0",
    }, () => {
      log(`Server running at http://0.0.0.0:${port}`);
    }).on('error', (err: any) => {
      if (err.code === 'EADDRINUSE') {
        log(`Port ${port} is already in use, trying another port...`);
        currentPortIndex++;
        if (currentPortIndex < alternatePorts.length) {
          tryListen(alternatePorts[currentPortIndex]);
        } else {
          log('All ports are in use. Please free up a port or specify a different port.');
          process.exit(1);
        }
      } else {
        console.error('Server error:', err);
        process.exit(1);
      }
    });
  }
  
  tryListen(preferredPort);
})();
