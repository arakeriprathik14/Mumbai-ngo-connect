import { Router } from 'express';
import { q, ownedNgo, recordConnection, ngoForContact } from '../db.js';
import { w } from '../util.js';
import { requireUser, requireRole } from '../middleware/auth.js';
import { sendMail } from '../mailer.js';

export const router = Router();

// A member contacts an NGO: saved in the database AND emailed to the NGO
router.post('/messages', requireUser, w(async (req, res) => {
  const { ngo_id, body } = req.body;
  if (!body?.trim() || body.length > 3000) return res.status(400).json({ error: 'Write a message (up to 3000 characters)' });
  const ngo = await ngoForContact(ngo_id);
  if (!ngo) return res.status(404).json({ error: 'NGO not found' });

  const { rows } = await q('INSERT INTO messages (ngo_id,from_user_id,body) VALUES ($1,$2,$3) RETURNING id', [ngo.id, req.user.id, body.trim()]);
  await recordConnection(req.user.id, ngo.id, 'message', rows[0].id);

  let status = 'no_address'; // NGO has no email on file yet; it still sees the message on its dashboard
  if (ngo.contact_email) {
    status = await sendMail({
      to: ngo.contact_email,
      replyTo: req.user.email,
      subject: `New message for ${ngo.name} from ${req.user.name} (Mumbai NGO Connect)`,
      text: `${req.user.name} (${req.user.email}) wrote to ${ngo.name} through Mumbai NGO Connect:\n\n${body.trim()}\n\nReply to this email to answer them directly.`,
    });
    if (status === 'sent') {
      sendMail({ to: req.user.email, subject: `Your message to ${ngo.name}`,
        text: `Hi ${req.user.name},\n\nWe have sent your message to ${ngo.name}:\n\n${body.trim()}\n\nThey can reply to you directly by email.` });
    }
  }
  await q('UPDATE messages SET email_status=$1 WHERE id=$2', [status, rows[0].id]);
  res.status(201).json({ ok: true, email_status: status });
}));

// Messages I sent (the member's side of the bridge)
router.get('/messages/mine', requireUser, w(async (req, res) => {
  const { rows } = await q(`
    SELECT m.id, m.body, m.created_at, m.email_status, n.name AS ngo_name
    FROM messages m JOIN ngos n ON n.id=m.ngo_id WHERE m.from_user_id=$1 ORDER BY m.created_at DESC`, [req.user.id]);
  res.json(rows);
}));

// Messages my NGO received (the NGO's side of the bridge)
router.get('/messages/inbox', requireUser, requireRole('ngo'), w(async (req, res) => {
  const ngo = await ownedNgo(req.user.id);
  if (!ngo) return res.json([]);
  const { rows } = await q(`
    SELECT m.id, m.body, m.created_at, u.name AS from_name, u.email AS from_email
    FROM messages m JOIN users u ON u.id=m.from_user_id WHERE m.ngo_id=$1 ORDER BY m.created_at DESC`, [ngo.id]);
  res.json(rows);
}));
