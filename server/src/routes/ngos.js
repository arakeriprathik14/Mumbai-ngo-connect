import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { q, ownedNgo, recordConnection } from '../db.js';
import { w } from '../util.js';
import { requireUser, requireRole } from '../middleware/auth.js';

export const router = Router();
router.param('id', (req, res, next, id) => (/^\d+$/.test(id) ? next() : res.status(400).json({ error: 'Bad id' })));

// ---- photo uploads (stored on disk in server/uploads, served at /uploads)
export const uploadDir = path.resolve('uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, Boolean(EXT[file.mimetype])),
});

// Saves an uploaded photo in the database and returns the address it is served from
export async function saveImage(file) {
  const { rows } = await q('INSERT INTO images (mime, data) VALUES ($1,$2) RETURNING id', [file.mimetype, file.buffer]);
  return `/api/images/${rows[0].id}`;
}
// Removes the stored file behind a photo address (also handles older files saved on disk)
async function dropImage(url) {
  if (url?.startsWith('/api/images/')) await q('DELETE FROM images WHERE id=$1', [url.split('/').pop()]);
  else if (url?.startsWith('/uploads/')) fs.unlink(path.join(uploadDir, path.basename(url)), () => {});
}

router.get('/images/:id', w(async (req, res) => {
  const { rows } = await q('SELECT mime, data FROM images WHERE id=$1', [req.params.id]);
  if (!rows[0]) return res.status(404).end();
  res.set('Content-Type', rows[0].mime);
  res.set('Cache-Control', 'public, max-age=86400');
  res.send(rows[0].data);
}));

// Admin, or the owner of this NGO
async function canEdit(user, ngoId) {
  if (user.role === 'admin') return true;
  const own = await ownedNgo(user.id);
  return own?.id === Number(ngoId);
}

router.get('/categories', w(async (req, res) => {
  const { rows } = await q(`
    SELECT c.id, c.slug, c.name, c.description, c.accepts,
           count(n.id) FILTER (WHERE n.status='approved')::int AS ngo_count
    FROM categories c LEFT JOIN ngos n ON n.category_id=c.id
    GROUP BY c.id ORDER BY c.id`);
  res.json(rows);
}));

// /api/ngos?category=animal-care&q=parel
router.get('/ngos', w(async (req, res) => {
  const params = [];
  let where = "n.status='approved'";
  if (req.query.category) { params.push(req.query.category); where += ` AND c.slug=$${params.length}`; }
  if (req.query.q) {
    params.push(`%${req.query.q}%`);
    where += ` AND (n.name ILIKE $${params.length} OR n.description ILIKE $${params.length} OR n.area ILIKE $${params.length})`;
  }
  const { rows } = await q(`
    SELECT n.id, n.name, n.description, n.area, n.website,
           c.slug AS category_slug, c.name AS category,
           (SELECT url FROM ngo_photos p WHERE p.ngo_id=n.id ORDER BY p.id LIMIT 1) AS cover
    FROM ngos n JOIN categories c ON c.id=n.category_id
    WHERE ${where} ORDER BY n.name`, params);
  res.json(rows);
}));

// Admin: NGOs waiting for approval
router.get('/ngos/pending', requireUser, requireRole('admin'), w(async (req, res) => {
  const { rows } = await q(`
    SELECT n.id, n.name, n.description, n.area, n.email, c.name AS category
    FROM ngos n JOIN categories c ON c.id=n.category_id WHERE n.status='pending' ORDER BY n.created_at`);
  res.json(rows);
}));

// Admin: NGOs that registered themselves (newest first), so fake ones can be removed
router.get('/ngos/registered', requireUser, requireRole('admin'), w(async (req, res) => {
  const { rows } = await q(`
    SELECT n.id, n.name, n.description, n.area, n.email, n.status, c.name AS category
    FROM ngos n JOIN categories c ON c.id=n.category_id
    WHERE n.owner_id IS NOT NULL ORDER BY n.created_at DESC LIMIT 50`);
  res.json(rows);
}));

router.get('/ngos/:id', w(async (req, res) => {
  const { rows } = await q(`
    SELECT n.id, n.name, n.description, n.area, n.address, n.phone, n.website,
           COALESCE(n.email, o.email) IS NOT NULL AS can_email,
           c.slug AS category_slug, c.name AS category, c.accepts
    FROM ngos n JOIN categories c ON c.id=n.category_id LEFT JOIN users o ON o.id=n.owner_id
    WHERE n.id=$1 AND n.status='approved'`, [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'NGO not found' });
  const photos = await q('SELECT id, url, caption FROM ngo_photos WHERE ngo_id=$1 ORDER BY id', [req.params.id]);
  res.json({ ...rows[0], photos: photos.rows });
}));

router.patch('/ngos/:id/approve', requireUser, requireRole('admin'), w(async (req, res) => {
  const status = req.body.status === 'rejected' ? 'rejected' : 'approved';
  await q('UPDATE ngos SET status=$1 WHERE id=$2', [status, req.params.id]);
  res.json({ ok: true, status });
}));

// Admin: give a registered NGO account control of a listed NGO
router.post('/ngos/:id/owner', requireUser, requireRole('admin'), w(async (req, res) => {
  const u = await q("UPDATE users SET role='ngo' WHERE email=$1 AND role<>'admin' RETURNING id", [req.body.email]);
  if (!u.rowCount) return res.status(404).json({ error: 'No such user' });
  await q('UPDATE ngos SET owner_id=$1 WHERE id=$2', [u.rows[0].id, req.params.id]);
  res.json({ ok: true });
}));

// Edit contact details (owner or admin)
router.patch('/ngos/:id', requireUser, w(async (req, res) => {
  if (!(await canEdit(req.user, req.params.id))) return res.status(403).json({ error: 'Not your NGO' });
  const { description, area, address, phone, email, website } = req.body;
  if (website && !/^https?:\/\//i.test(website)) return res.status(400).json({ error: 'Website must start with http:// or https://' });
  await q(`UPDATE ngos SET description=COALESCE($1,description), area=COALESCE($2,area), address=COALESCE($3,address),
           phone=COALESCE($4,phone), email=COALESCE($5,email), website=COALESCE($6,website) WHERE id=$7`,
    [description || null, area || null, address || null, phone || null, email || null, website || null, req.params.id]);
  res.json({ ok: true });
}));

router.post('/ngos/:id/photos', requireUser, upload.single('photo'), w(async (req, res) => {
  if (!(await canEdit(req.user, req.params.id))) return res.status(403).json({ error: 'Not your NGO' });
  if (!req.file) return res.status(400).json({ error: 'Choose a JPG, PNG or WebP image under 5 MB' });
  const { rows } = await q('INSERT INTO ngo_photos (ngo_id,url,caption) VALUES ($1,$2,$3) RETURNING id,url,caption',
    [req.params.id, await saveImage(req.file), req.body.caption || null]);
  res.status(201).json(rows[0]);
}));

router.delete('/ngos/:id/photos/:photoId', requireUser, w(async (req, res) => {
  if (!(await canEdit(req.user, req.params.id))) return res.status(403).json({ error: 'Not your NGO' });
  const { rows } = await q('DELETE FROM ngo_photos WHERE id=$1 AND ngo_id=$2 RETURNING url', [req.params.photoId, req.params.id]);
  await dropImage(rows[0]?.url);
  res.json({ ok: true });
}));

// Follows (these drive event notifications and count as connections)
router.get('/me/follows', requireUser, w(async (req, res) => {
  const { rows } = await q('SELECT ngo_id FROM follows WHERE user_id=$1', [req.user.id]);
  res.json(rows.map((r) => r.ngo_id));
}));
router.post('/ngos/:id/follow', requireUser, w(async (req, res) => {
  const r = await q('INSERT INTO follows (user_id, ngo_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [req.user.id, req.params.id]);
  if (r.rowCount) await recordConnection(req.user.id, req.params.id, 'follow');
  res.json({ following: true });
}));
router.delete('/ngos/:id/follow', requireUser, w(async (req, res) => {
  await q('DELETE FROM follows WHERE user_id=$1 AND ngo_id=$2', [req.user.id, req.params.id]);
  await q("DELETE FROM connections WHERE user_id=$1 AND ngo_id=$2 AND type='follow'", [req.user.id, req.params.id]);
  res.json({ following: false });
}));
