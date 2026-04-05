import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { initDb } from '../db.js';

const db = initDb();

// ─── Users ────────────────────────────────────────────────────────────────────
const users = [
  { email: 'admin@finance.dev',   name: 'Admin User',    role: 'admin',   password: 'Admin@1234' },
  { email: 'analyst@finance.dev', name: 'Analyst User',  role: 'analyst', password: 'Analyst@1234' },
  { email: 'viewer@finance.dev',  name: 'Viewer User',   role: 'viewer',  password: 'Viewer@1234' },
];

const insertUser = db.prepare(`
  INSERT OR IGNORE INTO users (email, name, role, password_hash)
  VALUES (@email, @name, @role, @password_hash)
`);

const seedUsers = db.transaction(() => {
  for (const u of users) {
    const password_hash = bcrypt.hashSync(u.password, 10);
    insertUser.run({ email: u.email, name: u.name, role: u.role, password_hash });
    console.log(`  ✓ user: ${u.email}  (${u.role})`);
  }
});

// ─── Records ──────────────────────────────────────────────────────────────────
const categories = {
  income:  ['Salary', 'Freelance', 'Investments', 'Rental Income', 'Bonus'],
  expense: ['Rent', 'Utilities', 'Groceries', 'Transport', 'Healthcare', 'Entertainment', 'Insurance'],
};

const insertRecord = db.prepare(`
  INSERT INTO records (user_id, amount, type, category, date, notes)
  VALUES (@user_id, @amount, @type, @category, @date, @notes)
`);

function randomBetween(min, max) {
  return +(Math.random() * (max - min) + min).toFixed(2);
}

function randomDate(monthsBack = 12) {
  const d = new Date();
  d.setMonth(d.getMonth() - Math.floor(Math.random() * monthsBack));
  d.setDate(Math.floor(Math.random() * 28) + 1);
  return d.toISOString().slice(0, 10);
}

const seedRecords = db.transaction((adminId) => {
  for (let i = 0; i < 60; i++) {
    const type     = Math.random() > 0.4 ? 'expense' : 'income';
    const cats     = categories[type];
    const category = cats[Math.floor(Math.random() * cats.length)];
    const amount   = type === 'income' ? randomBetween(500, 8000) : randomBetween(50, 2000);
    insertRecord.run({
      user_id:  adminId,
      amount,
      type,
      category,
      date:  randomDate(),
      notes: `Seeded ${type} record — ${category}`,
    });
  }
  console.log('  ✓ 60 financial records inserted');
});

// ─── Run ─────────────────────────────────────────────────────────────────────
console.log('\nSeeding users...');
seedUsers();

const admin = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@finance.dev');
console.log('\nSeeding records...');
seedRecords(admin.id);

console.log('\n✓ Seed complete.\n');
console.log('Default credentials:');
console.log('  admin@finance.dev    /  Admin@1234');
console.log('  analyst@finance.dev  /  Analyst@1234');
console.log('  viewer@finance.dev   /  Viewer@1234\n');
