import { getDb } from '../db.js';
import { NotFoundError } from '../models/errors.js';

const SAFE_COLS = 'id, email, name, role, status, created_at, updated_at';

export function listUsers({ page = 1, limit = 20 } = {}) {
  const db     = getDb();
  const offset = (page - 1) * limit;
  const users  = db.prepare(`SELECT ${SAFE_COLS} FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(limit, offset);
  const { total } = db.prepare('SELECT COUNT(*) AS total FROM users').get();
  return { users, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export function getUserById(id) {
  const db   = getDb();
  const user = db.prepare(`SELECT ${SAFE_COLS} FROM users WHERE id = ?`).get(id);
  if (!user) throw new NotFoundError('User not found');
  return user;
}

export function updateRole(id, role) {
  const db = getDb();
  const result = db.prepare(
    "UPDATE users SET role = @role, updated_at = datetime('now') WHERE id = @id"
  ).run({ id, role });
  if (result.changes === 0) throw new NotFoundError('User not found');
  return getUserById(id);
}

export function updateStatus(id, status) {
  const db = getDb();
  const result = db.prepare(
    "UPDATE users SET status = @status, updated_at = datetime('now') WHERE id = @id"
  ).run({ id, status });
  if (result.changes === 0) throw new NotFoundError('User not found');
  return getUserById(id);
}
