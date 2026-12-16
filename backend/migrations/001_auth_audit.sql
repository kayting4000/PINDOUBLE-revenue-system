CREATE TABLE IF NOT EXISTS App_User (
  user_id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'staff')),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS App_Session (
  session_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES App_User(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS Audit_Log (
  audit_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  actor_email TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details TEXT NOT NULL DEFAULT '{}',
  ip_address TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES App_User(user_id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_app_session_expires ON App_Session(expires_at);
CREATE INDEX IF NOT EXISTS idx_audit_log_created ON Audit_Log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_user ON Audit_Log(user_id, created_at DESC);
