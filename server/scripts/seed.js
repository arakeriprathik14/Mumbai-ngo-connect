// Loads data/ngos.json into the database. Safe to run again: NGOs that already exist are skipped.
// Usage (from the server folder): npm run seed       or       npm run seed:demo  (also adds sample events)
import 'dotenv/config';
import fs from 'fs';
import { pool } from '../src/db.js';

const ngos = JSON.parse(fs.readFileSync(new URL('../../data/ngos.json', import.meta.url), 'utf8'));
const cats = Object.fromEntries((await pool.query('SELECT slug, id FROM categories')).rows.map((c) => [c.slug, c.id]));

let added = 0;
for (const n of ngos) {
  if (!cats[n.category]) { console.log(`Unknown category "${n.category}" for ${n.name}, skipped`); continue; }
  const r = await pool.query(
    `INSERT INTO ngos (name, category_id, description, area, address, phone, email, website, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'approved') ON CONFLICT (name) DO NOTHING`,
    [n.name, cats[n.category], n.description, n.area, n.address || null, n.phone || null, n.email || null, n.website || null]);
  added += r.rowCount;
}
console.log(`Added ${added} NGOs, skipped ${ngos.length - added}.`);

if (process.argv.includes('--demo')) {
  await pool.query(fs.readFileSync(new URL('../../database/demo_events.sql', import.meta.url), 'utf8'));
  console.log('Added sample events.');
}
await pool.end();
