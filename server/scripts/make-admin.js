// Makes a registered account an admin.
// Usage (from the server folder): npm run make-admin -- you@example.com
import 'dotenv/config';
import { pool } from '../src/db.js';

const email = (process.argv[2] || '').toLowerCase();
if (!email) { console.log('Usage: npm run make-admin -- you@example.com'); process.exit(1); }
const r = await pool.query("UPDATE users SET role='admin' WHERE email=$1", [email]);
console.log(r.rowCount ? `${email} is now an admin.` : 'No account with that email. Register on the site first.');
await pool.end();
