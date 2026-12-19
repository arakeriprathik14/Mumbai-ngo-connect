import jwt from 'jsonwebtoken';
import { q } from '../db.js';

if (!process.env.JWT_SECRET) throw new Error('Set JWT_SECRET in server/.env');

export const signToken = (user) => jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });

// Checks the login token and loads the member
export async function requireUser(req, res, next) {
  try {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Sign in required' });
    let id;
    try { id = jwt.verify(token, process.env.JWT_SECRET).sub; }
    catch { return res.status(401).json({ error: 'Session expired, sign in again' }); }
    const { rows } = await q('SELECT id, name, email, role FROM users WHERE id=$1', [id]);
    if (!rows[0]) return res.status(401).json({ error: 'Account no longer exists' });
    req.user = rows[0];
    next();
  } catch (e) { next(e); }
}

export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Not allowed for your account' });
