import { Router } from 'express';
import { q, ownedNgo } from '../db.js';
import { w } from '../util.js';
import { requireUser, requireRole } from '../middleware/auth.js';

export const router = Router();

// Called by the website on every page view. visitor_id is a random id stored in the visitor's browser.
router.post('/track', w(async (req, res) => {
  const { visitor_id, path, ngo_id } = req.body;
  if (typeof visitor_id !== 'string' || visitor_id.length < 8 || visitor_id.length > 64) return res.status(400).json({ error: 'Bad visitor' });
  await q('INSERT INTO site_visits (visitor_id,path,ngo_id) VALUES ($1,$2,$3)',
    [visitor_id, String(path || '/').slice(0, 200), Number.isInteger(ngo_id) ? ngo_id : null]);
  res.json({ ok: true });
}));

// Public numbers for the home page
router.get('/stats', w(async (req, res) => {
  const { rows } = await q(`SELECT
    (SELECT count(*) FROM ngos WHERE status='approved')::int AS ngos,
    (SELECT count(*) FROM users WHERE role='user')::int AS members,
    (SELECT count(DISTINCT visitor_id) FROM site_visits)::int AS visitors,
    (SELECT count(*) FROM connections)::int AS connections,
    (SELECT count(DISTINCT user_id) FROM connections)::int AS members_connected,
    (SELECT count(*) FROM donations)::int AS donations`);
  res.json(rows[0]);
}));

// Admin: totals, last 30 days of visitors, and one row per NGO
router.get('/admin/stats', requireUser, requireRole('admin'), w(async (req, res) => {
  const totals = (await q(`SELECT
    (SELECT count(*) FROM site_visits)::int AS page_views,
    (SELECT count(DISTINCT visitor_id) FROM site_visits)::int AS visitors,
    (SELECT count(*) FROM users WHERE role='user')::int AS members,
    (SELECT count(*) FROM users WHERE role='ngo')::int AS ngo_accounts,
    (SELECT count(*) FROM connections)::int AS connections,
    (SELECT count(DISTINCT user_id) FROM connections)::int AS members_connected,
    (SELECT count(*) FROM messages)::int AS messages,
    (SELECT count(*) FROM donations)::int AS donations`)).rows[0];
  const daily = (await q(`SELECT date_trunc('day',created_at)::date AS day, count(DISTINCT visitor_id)::int AS visitors
    FROM site_visits WHERE created_at > now() - interval '30 days' GROUP BY 1 ORDER BY 1`)).rows;
  const perNgo = (await q(`
    SELECT n.id, n.name, c.name AS category,
      (SELECT count(*) FROM site_visits v WHERE v.ngo_id=n.id)::int AS views,
      (SELECT count(DISTINCT visitor_id) FROM site_visits v WHERE v.ngo_id=n.id)::int AS unique_viewers,
      (SELECT count(*) FROM connections x WHERE x.ngo_id=n.id AND x.type='follow')::int AS followers,
      (SELECT count(*) FROM connections x WHERE x.ngo_id=n.id AND x.type='message')::int AS messages,
      (SELECT count(*) FROM connections x WHERE x.ngo_id=n.id AND x.type='donation')::int AS donations,
      (SELECT count(DISTINCT user_id) FROM connections x WHERE x.ngo_id=n.id)::int AS members_connected
    FROM ngos n JOIN categories c ON c.id=n.category_id WHERE n.status='approved'
    ORDER BY members_connected DESC, views DESC, n.name`)).rows;
  res.json({ totals, daily, perNgo });
}));

// NGO dashboard numbers
router.get('/ngo/stats', requireUser, requireRole('ngo'), w(async (req, res) => {
  const ngo = await ownedNgo(req.user.id);
  if (!ngo) return res.json(null);
  const { rows } = await q(`SELECT
    (SELECT count(*) FROM site_visits WHERE ngo_id=$1)::int AS views,
    (SELECT count(DISTINCT visitor_id) FROM site_visits WHERE ngo_id=$1)::int AS unique_viewers,
    (SELECT count(*) FROM connections WHERE ngo_id=$1 AND type='follow')::int AS followers,
    (SELECT count(*) FROM connections WHERE ngo_id=$1 AND type='message')::int AS messages,
    (SELECT count(*) FROM connections WHERE ngo_id=$1 AND type='donation')::int AS donations,
    (SELECT count(DISTINCT user_id) FROM connections WHERE ngo_id=$1)::int AS members_connected`, [ngo.id]);
  res.json({ ngo: { id: ngo.id, name: ngo.name }, ...rows[0] });
}));

// A member's own connections with NGOs
router.get('/me/connections', requireUser, w(async (req, res) => {
  const { rows } = await q(`
    SELECT c.type, c.created_at, n.id AS ngo_id, n.name AS ngo_name
    FROM connections c JOIN ngos n ON n.id=c.ngo_id WHERE c.user_id=$1 ORDER BY c.created_at DESC`, [req.user.id]);
  res.json(rows);
}));
