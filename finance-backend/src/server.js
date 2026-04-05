import 'dotenv/config';
import { initDb } from './db.js';
import app from './app.js';

const PORT = process.env.PORT ?? 3000;

// Initialise DB schema on every startup (idempotent — uses CREATE IF NOT EXISTS)
initDb();

app.listen(PORT, () => {
  console.log(`\n🚀  Finance Backend running on http://localhost:${PORT}`);
  console.log(`    Environment : ${process.env.NODE_ENV ?? 'development'}`);
  console.log(`    Database    : ${process.env.DB_PATH ?? './finance.db'}\n`);
});
