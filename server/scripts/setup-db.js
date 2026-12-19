// Creates all tables and the 7 causes. Safe to run again.
// Usage (from the server folder): npm run db:setup
import 'dotenv/config';
import fs from 'fs';
import { pool } from '../src/db.js';

const sql = fs.readFileSync(new URL('../../database/schema.sql', import.meta.url), 'utf8');
await pool.query(sql);
console.log('Database tables are ready.');
await pool.end();
