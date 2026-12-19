import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { q } from '../db.js';
import { w } from '../util.js';
import { requireUser, signToken } from '../middleware/auth.js';

export const router = Router();

// Simple brute-force guard: 5 wrong passwords per email locks it for 15 minutes
const fails = new Map();
const locked = (email) => (fails.get(email)?.until || 0) > Date.now();
const fail = (email) => {
  const f = fails.get(email) || { n: 0 };
  f.n += 1;
  if (f.n >= 5) { f.until = Date.now() + 15 * 60 * 1000; f.n = 0; }
  fails.set(email, f);
};

router.post('/auth/register', w(async (req, res) => {
  const { role, name, password, ngo } = req.body;
  const email = (req.body.email || '').trim().toLowerCase();
  if (!['user', 'ngo'].includes(role) || !name?.trim()) return res.status(400).json({ error: 'Name and role are required' });
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email' });
  if (!password || password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });

  let categoryId;
  if (role === 'ngo') {
    if (!ngo?.name?.trim() || !ngo?.category_slug || !ngo?.area?.trim()) return res.status(400).json({ error: 'NGO name, cause and area are required' });
    const cat = await q('SELECT id FROM categories WHERE slug=$1', [ngo.category_slug]);
    if (!cat.rows[0]) return res.status(400).json({ error: 'Unknown cause' });
    categoryId = cat.rows[0].id;
    if (ngo.website?.trim() && !/^https?:\/\//i.test(ngo.website.trim())) ngo.website = 'https://' + ngo.website.trim();
    const dup = await q('SELECT 1 FROM ngos WHERE lower(name)=lower($1)', [ngo.name.trim()]);
    if (dup.rowCount) return res.status(409).json({ error: 'An NGO with this name is already listed. If it is yours, ask an admin to link it to your account.' });
  }
  if ((await q('SELECT 1 FROM users WHERE email=$1', [email])).rowCount) return res.status(409).json({ error: 'That email is already registered' });

  const hash = await bcrypt.hash(password, 10);
  const u = await q('INSERT INTO users (name,email,password_hash,role) VALUES ($1,$2,$3,$4) RETURNING id,name,email,role',
    [name.trim(), email, hash, role]);
  let ngoId = null;
  if (role === 'ngo') {
    // Listed on the site straight away. Set AUTO_APPROVE_NGOS=false in server/.env to review new NGOs first.
    const status = process.env.AUTO_APPROVE_NGOS === 'false' ? 'pending' : 'approved';
    const n = await q(`INSERT INTO ngos (name,category_id,description,area,address,phone,email,website,owner_id,status)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [ngo.name.trim(), categoryId, ngo.description?.trim() || 'Community work', ngo.area.trim(), ngo.address?.trim() || null,
       ngo.phone?.trim() || null, email, ngo.website?.trim() || null, u.rows[0].id, status]);
    ngoId = n.rows[0].id;
  }
  res.status(201).json({ token: signToken(u.rows[0]), user: u.rows[0], ngo_id: ngoId });
}));

router.post('/auth/login', w(async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  if (locked(email)) return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
  const { rows } = await q('SELECT id,name,email,role,password_hash FROM users WHERE email=$1', [email]);
  const ok = rows[0] && (await bcrypt.compare(req.body.password || '', rows[0].password_hash));
  if (!ok) { fail(email); return res.status(401).json({ error: 'Wrong email or password' }); }
  fails.delete(email);
  const { password_hash, ...user } = rows[0];
  res.json({ token: signToken(user), user });
}));

// Current member + the NGO they run (if any)
router.get('/me', requireUser, w(async (req, res) => {
  const own = await q('SELECT id,name,status FROM ngos WHERE owner_id=$1 LIMIT 1', [req.user.id]);
  res.json({ user: req.user, ngo: own.rows[0] || null });
}));
