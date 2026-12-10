PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  student_email TEXT NOT NULL,
  amount_inr INTEGER NOT NULL CHECK (amount_inr = 199),
  payment_reference TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('verified','refunded','rejected')),
  verified_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS licenses (
  id TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  amount_inr INTEGER NOT NULL CHECK (amount_inr = 199),
  payment_reference TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'issued'
    CHECK (status IN ('issued','active','revoked')),
  created_at TEXT NOT NULL,
  activated_at TEXT,
  last_verified_at TEXT,
  revoked_at TEXT,
  FOREIGN KEY (payment_reference) REFERENCES payments(payment_reference)
);

CREATE INDEX IF NOT EXISTS idx_licenses_email ON licenses(email);
CREATE INDEX IF NOT EXISTS idx_licenses_status ON licenses(status);

CREATE TABLE IF NOT EXISTS activation_events (
  id TEXT PRIMARY KEY,
  license_id TEXT NOT NULL,
  email TEXT NOT NULL,
  event_type TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (license_id) REFERENCES licenses(id)
);

CREATE TABLE IF NOT EXISTS admin_logs (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL,
  license_id TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at TEXT NOT NULL
);