import Database from 'better-sqlite3';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const __dirname = dirname(fileURLToPath(import.meta.url));

process.env.JWT_SECRET = 'test_secret_key_for_jest_testing_only';
process.env.NODE_ENV   = 'test';
process.env.DB_PATH    = ':memory:';   // in-memory DB per test run

// ─── Bootstrap in-memory DB ───────────────────────────────────────────────────
export function createTestDb() {
  const db     = new Database(':memory:');
  const schema = readFileSync(join(__dirname, '../src/models/schema.sql'), 'utf8');
  db.pragma('foreign_keys = ON');
  db.exec(schema);
  return db;
}

// ─── Create a user and return their JWT ──────────────────────────────────────
export function seedUser(db, overrides = {}) {
  const defaults = {
    email: 'test@example.com',
    name:  'Test User',
    role:  'viewer',
    password: 'TestPass@1',
  };
  const u    = { ...defaults, ...overrides };
  const hash = bcrypt.hashSync(u.password, 1);   // cost=1 for speed in tests

  const user = db.prepare(`
    INSERT INTO users (email, name, role, password_hash)
    VALUES (@email, @name, @role, @password_hash)
    RETURNING id, email, name, role, status
  `).get({ email: u.email, name: u.name, role: u.role, password_hash: hash });

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
  return { user, token };
}

// ─── Create a financial record ────────────────────────────────────────────────
export function seedRecord(db, userId, overrides = {}) {
  const defaults = {
    amount:   500,
    type:     'income',
    category: 'Salary',
    date:     '2024-03-01',
    notes:    'Test record',
  };
  const r = { ...defaults, ...overrides };
  return db.prepare(`
    INSERT INTO records (user_id, amount, type, category, date, notes)
    VALUES (@userId, @amount, @type, @category, @date, @notes)
    RETURNING *
  `).get({ userId, ...r });
}
