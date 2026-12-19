import { q } from './db.js';
import { sendMail } from './mailer.js';

// Email everyone who follows an NGO. Never throws.
export async function notifyFollowers(ngo, title, body) {
  try {
    const { rows } = await q(
      `SELECT u.name, u.email FROM follows f JOIN users u ON u.id=f.user_id WHERE f.ngo_id=$1`, [ngo.id]);
    await Promise.allSettled(rows.map((u) => sendMail({
      to: u.email,
      subject: `${ngo.name}: ${title}`,
      text: `Hi ${u.name},\n\n${ngo.name}, an NGO you follow on Mumbai NGO Connect, has a ${title}:\n\n${body}\n\nYou can see all events on the Events page of the site.`,
    })));
  } catch (e) {
    console.error('Event emails failed:', e.message);
  }
}
