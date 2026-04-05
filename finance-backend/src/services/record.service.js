import { getDb } from '../db.js';
import { NotFoundError } from '../models/errors.js';

// ─── List with dynamic filters ────────────────────────────────────────────────
export function listRecords({ type, category, from, to, search, page, limit, sort }) {
  const db         = getDb();
  const conditions = ['r.deleted_at IS NULL'];
  const params     = [];

  if (type)     { conditions.push('r.type = ?');          params.push(type); }
  if (category) { conditions.push('r.category = ?');      params.push(category); }
  if (from)     { conditions.push('r.date >= ?');          params.push(from); }
  if (to)       { conditions.push('r.date <= ?');          params.push(to); }
  if (search)   {
    conditions.push('(r.notes LIKE ? OR r.category LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  const [sortField, sortDir] = sort.split(':');
  const orderMap = { date: 'r.date', amount: 'r.amount' };
  const orderBy  = `${orderMap[sortField] ?? 'r.date'} ${sortDir === 'asc' ? 'ASC' : 'DESC'}`;

  const where  = conditions.join(' AND ');
  const offset = (page - 1) * limit;

  const records = db.prepare(`
    SELECT r.*, u.name AS created_by_name
    FROM records r
    JOIN users u ON u.id = r.user_id
    WHERE ${where}
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset);

  const { total } = db.prepare(
    `SELECT COUNT(*) AS total FROM records r WHERE ${where}`
  ).get(...params);

  return { records, total, page, limit, totalPages: Math.ceil(total / limit) };
}

// ─── Get single record ────────────────────────────────────────────────────────
export function getRecordById(id) {
  const db     = getDb();
  const record = db.prepare(
    'SELECT * FROM records WHERE id = ? AND deleted_at IS NULL'
  ).get(id);
  if (!record) throw new NotFoundError('Record not found');
  return record;
}

// ─── Create ───────────────────────────────────────────────────────────────────
export function createRecord(userId, data) {
  const db = getDb();
  return db.prepare(`
    INSERT INTO records (user_id, amount, type, category, date, notes)
    VALUES (@userId, @amount, @type, @category, @date, @notes)
    RETURNING *
  `).get({ userId, ...data });
}

// ─── Update (partial) ─────────────────────────────────────────────────────────
export function updateRecord(id, data) {
  const db     = getDb();
  const record = getRecordById(id);   // throws if not found

  const updated = { ...record, ...data };
  db.prepare(`
    UPDATE records
    SET amount = @amount, type = @type, category = @category,
        date = @date, notes = @notes, updated_at = datetime('now')
    WHERE id = @id AND deleted_at IS NULL
  `).run({ ...updated, id });

  return getRecordById(id);
}

// ─── Soft delete ──────────────────────────────────────────────────────────────
export function deleteRecord(id) {
  const db = getDb();
  const result = db.prepare(
    "UPDATE records SET deleted_at = datetime('now') WHERE id = ? AND deleted_at IS NULL"
  ).run(id);
  if (result.changes === 0) throw new NotFoundError('Record not found');
}
