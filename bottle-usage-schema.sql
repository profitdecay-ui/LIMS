-- Create the bottle_usage table if it doesn't exist
CREATE TABLE IF NOT EXISTS bottle_usage (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bottle_id INTEGER NOT NULL,
  request_id TEXT NOT NULL,
  usage_date TEXT NOT NULL,
  used_by TEXT NOT NULL,
  amount TEXT NOT NULL,
  purpose TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create the test_requests table if it doesn't exist
CREATE TABLE IF NOT EXISTS test_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  requested_by INTEGER NOT NULL,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
