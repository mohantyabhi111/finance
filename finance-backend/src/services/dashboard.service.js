import { getDb } from '../db.js';

// ─── Total income / expenses / net balance ────────────────────────────────────
export function getSummary() {
  const db = getDb();
  return db.prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 0) AS totalIncome,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS totalExpenses,
      COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE -amount END), 0) AS netBalance,
      COUNT(*) AS recordCount
    FROM records
    WHERE deleted_at IS NULL
  `).get();
}

// ─── Totals broken down by category ──────────────────────────────────────────
export function getCategoryBreakdown() {
  const db = getDb();
  return db.prepare(`
    SELECT
      category,
      type,
      COUNT(*)          AS count,
      SUM(amount)       AS total,
      AVG(amount)       AS average,
      MIN(amount)       AS min,
      MAX(amount)       AS max
    FROM records
    WHERE deleted_at IS NULL
    GROUP BY category, type
    ORDER BY total DESC
  `).all();
}

// ─── Monthly trends (last 12 months) ─────────────────────────────────────────
export function getMonthlyTrends() {
  const db = getDb();
  return db.prepare(`
    SELECT
      strftime('%Y-%m', date) AS month,
      COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 0) AS income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expenses,
      COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE -amount END), 0) AS net
    FROM records
    WHERE deleted_at IS NULL
      AND date >= date('now', '-12 months')
    GROUP BY month
    ORDER BY month DESC
  `).all();
}

// ─── Recent activity ──────────────────────────────────────────────────────────
export function getRecentActivity(limit = 10) {
  const db = getDb();
  return db.prepare(`
    SELECT r.*, u.name AS created_by_name
    FROM records r
    JOIN users u ON u.id = r.user_id
    WHERE r.deleted_at IS NULL
    ORDER BY r.created_at DESC
    LIMIT ?
  `).all(limit);
}
