-- ─── Users ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  email         TEXT UNIQUE NOT NULL COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  name          TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'viewer'
                  CHECK(role IN ('admin','analyst','viewer')),
  status        TEXT NOT NULL DEFAULT 'active'
                  CHECK(status IN ('active','inactive')),
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─── Financial records ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS records (
  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  amount     REAL NOT NULL CHECK(amount > 0),
  type       TEXT NOT NULL CHECK(type IN ('income','expense')),
  category   TEXT NOT NULL,
  date       TEXT NOT NULL,          -- ISO 8601 YYYY-MM-DD
  notes      TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT DEFAULT NULL       -- NULL = active (soft delete)
);

-- ─── Indexes ──────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_records_date     ON records(date);
CREATE INDEX IF NOT EXISTS idx_records_type     ON records(type);
CREATE INDEX IF NOT EXISTS idx_records_category ON records(category);
CREATE INDEX IF NOT EXISTS idx_records_user_id  ON records(user_id);
CREATE INDEX IF NOT EXISTS idx_records_active   ON records(deleted_at) WHERE deleted_at IS NULL;
