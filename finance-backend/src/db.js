import Database from 'better-sqlite3';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DB_PATH = process.env.DB_PATH ?? './finance.db';

let _db = null;

export function getDb() {
  if (!_db) {
    _db = new Database(DB_PATH);
    _db.pragma('journal_mode = WAL');   // better concurrency
    _db.pragma('foreign_keys = ON');    // enforce FK constraints
  }
  return _db;
}

export function initDb() {
  const db     = getDb();
  const schema = readFileSync(join(__dirname, 'models/schema.sql'), 'utf8');
  db.exec(schema);
  return db;
}
