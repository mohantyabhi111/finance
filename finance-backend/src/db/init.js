import 'dotenv/config';
import { initDb } from '../db.js';

initDb();
console.log('✓ Database initialised at', process.env.DB_PATH ?? './finance.db');
