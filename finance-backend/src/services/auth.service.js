import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDb } from '../db.js';
import { ConflictError, UnauthorizedError } from '../models/errors.js';

export async function register({ name, email, password }) {
  const db = getDb();

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) throw new ConflictError('An account with this email already exists');

  const password_hash = await bcrypt.hash(password, 10);
  const user = db.prepare(`
    INSERT INTO users (email, name, password_hash)
    VALUES (@email, @name, @password_hash)
    RETURNING id, email, name, role, status, created_at
  `).get({ email, name, password_hash });

  return { user, token: signToken(user) };
}
const a
export async function login({ email, password }) {
  const db = getDb();

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) throw new UnauthorizedError('Invalid email or password');
  if (user.status === 'inactive') throw new UnauthorizedError('Account is inactive');

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) throw new UnauthorizedError('Invalid email or password');

  const { password_hash: _, ...safeUser } = user;
  return { user: safeUser, token: signToken(user) };
}

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES ?? '7d' }
  );
}
