import { Router } from 'express';
import { q, ownedNgo, recordConnection, ngoForContact } from '../db.js';
import { w } from '../util.js';
import { requireUser, requireRole } from '../middleware/auth.js';
import { sendMail } from '../mailer.js';

export const router = Router();

// What NGOs are asking for, with their cause so the page can group them
router.get('/needs', w(async (req, res) => {
  const { rows } = await q(`
    SELECT d.id, d.ngo_id, d.title, d.quantity, n.name AS ngo_name, c.slug AS category_slug
    FROM donation_needs d JOIN ngos n ON n.id=d.ngo_id JOIN categories c ON c.id=n.category_id
    WHERE d.status='open' AND n.status='approved' ORDER BY d.created_at DESC`);
  res.json(rows);
}));

router.post('/needs', requireUser, requireRole('ngo'), w(async (req, res) => {
  const ngo = await ownedNgo(req.user.id);
  if (!ngo) return res.status(403).json({ error: 'Your NGO is not approved yet' });
  if (!req.body.title?.trim()) return res.status(400).json({ error: 'Describe the items you need' });
  const { rows } = await q('INSERT INTO donation_needs (ngo_id,title,quantity) VALUES ($1,$2,$3) RETURNING *',
    [ngo.id, req.body.title.trim(), req.body.quantity || null]);
  res.status(201).json(rows[0]);
}));

// Offer items (any signed-in member, including NGOs). Saved, linked to the NGO, and emailed to it.
router.post('/donations', requireUser, w(async (req, res) => {
  const { ngo_id, need_id, item_type, quantity, handover, note } = req.body;
  const qty = Number(quantity);
  const ngo = await ngoForContact(ngo_id);
  if (!ngo) return res.status(404).json({ error: 'NGO not found' });
  if (!ngo.accepts.includes(item_type)) return res.status(400).json({ error: `${ngo.name} works in a cause that usually takes: ${ngo.accepts.join(', ')}` });
  if (!Number.isInteger(qty) || qty < 1 || !['drop_off', 'pickup'].includes(handover)) return res.status(400).json({ error: 'Check quantity and handover' });

  const { rows } = await q(
    'INSERT INTO donations (donor_id,ngo_id,need_id,item_type,quantity,handover,note) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id',
    [req.user.id, ngo.id, need_id || null, item_type, qty, handover, note?.trim() || null]);
  await recordConnection(req.user.id, ngo.id, 'donation', rows[0].id);

  let status = 'no_address';
  if (ngo.contact_email) {
    status = await sendMail({
      to: ngo.contact_email,
      replyTo: req.user.email,
      subject: `Donation offer for ${ngo.name}: ${qty} x ${item_type}`,
      text: `${req.user.name} (${req.user.email}) offers ${qty} x ${item_type} to ${ngo.name}.\nHandover: ${handover === 'pickup' ? 'needs pickup' : 'will drop off'}.\n${note ? 'Note: ' + note + '\n' : ''}\nAccept or decline it from your dashboard on Mumbai NGO Connect, or reply to this email.`,
    });
  }
  res.status(201).json({ ok: true, email_status: status });
}));

router.get('/donations/mine', requireUser, w(async (req, res) => {
  const { rows } = await q(`
    SELECT d.id, d.item_type, d.quantity, d.handover, d.status, d.created_at, n.name AS ngo_name
    FROM donations d JOIN ngos n ON n.id=d.ngo_id WHERE d.donor_id=$1 ORDER BY d.created_at DESC`, [req.user.id]);
  res.json(rows);
}));

// NGO dashboard: offers made to my NGO
router.get('/donations/incoming', requireUser, requireRole('ngo'), w(async (req, res) => {
  const ngo = await ownedNgo(req.user.id);
  if (!ngo) return res.json([]);
  const { rows } = await q(`
    SELECT d.id, d.item_type, d.quantity, d.handover, d.note, d.status, d.created_at, u.name AS donor_name, u.email AS donor_email
    FROM donations d JOIN users u ON u.id=d.donor_id WHERE d.ngo_id=$1 ORDER BY d.created_at DESC`, [ngo.id]);
  res.json(rows);
}));

router.patch('/donations/:id', requireUser, requireRole('ngo'), w(async (req, res) => {
  if (!['accepted', 'declined', 'collected'].includes(req.body.status)) return res.status(400).json({ error: 'Bad status' });
  const ngo = await ownedNgo(req.user.id);
  const { rows } = await q(
    `UPDATE donations d SET status=$1 FROM users u WHERE d.id=$2 AND d.ngo_id=$3 AND u.id=d.donor_id
     RETURNING u.email AS donor_email, u.name AS donor_name, d.item_type`, [req.body.status, req.params.id, ngo?.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Donation not found for your NGO' });
  sendMail({ to: rows[0].donor_email, subject: `Your donation to ${ngo.name} was ${req.body.status}`,
    text: `Hi ${rows[0].donor_name},\n\n${ngo.name} marked your ${rows[0].item_type} donation as ${req.body.status}.` });
  res.json({ ok: true });
}));
