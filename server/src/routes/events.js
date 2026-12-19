import { Router } from 'express';
import { q, ownedNgo } from '../db.js';
import { w } from '../util.js';
import { requireUser, requireRole } from '../middleware/auth.js';
import { notifyFollowers } from '../notify.js';
import { upload, saveImage } from './ngos.js';

export const router = Router();

// /api/events            upcoming events, soonest first
// /api/events?when=past  recent events, newest first
router.get('/events', w(async (req, res) => {
  const past = req.query.when === 'past';
  const { rows } = await q(`
    SELECT e.id, e.ngo_id, e.title, e.event_date, e.venue, e.description, e.is_demo, e.photo_url,
           n.name AS ngo_name, c.slug AS category_slug
    FROM events e JOIN ngos n ON n.id=e.ngo_id JOIN categories c ON c.id=n.category_id
    WHERE n.status='approved' AND ${past ? 'e.event_date < current_date' : 'e.event_date >= current_date'}
    ORDER BY e.event_date ${past ? 'DESC LIMIT 30' : 'ASC'}`);
  res.json(rows);
}));

// An NGO adds an event. A date in the past adds it to "Recent events".
router.post('/events', requireUser, requireRole('ngo'), w(async (req, res) => {
  const ngo = await ownedNgo(req.user.id);
  if (!ngo) return res.status(403).json({ error: 'Your NGO is not approved yet' });
  const { title, event_date, venue, description } = req.body;
  if (!title?.trim() || !event_date) return res.status(400).json({ error: 'Title and date are required' });
  const { rows } = await q(
    'INSERT INTO events (ngo_id,title,event_date,venue,description) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [ngo.id, title.trim(), event_date, venue || null, description || null]);
  if (event_date >= new Date().toISOString().slice(0, 10)) notifyFollowers(ngo, 'new event', `${title.trim()} on ${event_date}`);
  res.status(201).json(rows[0]);
}));

// Add a photo to one of my NGO's events (JPG, PNG or WebP, up to 5 MB)
router.post('/events/:id/photo', requireUser, requireRole('ngo'), upload.single('photo'), w(async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ error: 'Bad id' });
  if (!req.file) return res.status(400).json({ error: 'Choose a JPG, PNG or WebP image under 5 MB' });
  const ngo = await ownedNgo(req.user.id);
  const owned = await q('SELECT 1 FROM events WHERE id=$1 AND ngo_id=$2', [req.params.id, ngo?.id]);
  if (!owned.rowCount) return res.status(404).json({ error: 'Event not found for your NGO' });
  await q('UPDATE events SET photo_url=$1 WHERE id=$2', [await saveImage(req.file), req.params.id]);
  res.json({ ok: true });
}));
