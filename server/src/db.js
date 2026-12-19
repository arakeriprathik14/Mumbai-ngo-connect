import pg from 'pg';

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
pool.on('error', (e) => console.error('Database connection error:', e.message)); // idle connections can be dropped
export const q = (text, params) => pool.query(text, params);

// The approved NGO owned by this user, or undefined
export async function ownedNgo(userId) {
  const { rows } = await q("SELECT * FROM ngos WHERE owner_id=$1 AND status='approved' LIMIT 1", [userId]);
  return rows[0];
}

// Records a link between a member and an NGO (follow, message or donation)
export const recordConnection = (userId, ngoId, type, refId = null) =>
  q('INSERT INTO connections (user_id,ngo_id,type,ref_id) VALUES ($1,$2,$3,$4)', [userId, ngoId, type, refId]);

// The NGO plus the address we can email (its own, else its owner's)
export async function ngoForContact(id) {
  const { rows } = await q(
    `SELECT n.id, n.name, COALESCE(n.email, o.email) AS contact_email, c.accepts
     FROM ngos n JOIN categories c ON c.id=n.category_id LEFT JOIN users o ON o.id=n.owner_id
     WHERE n.id=$1 AND n.status='approved'`, [id]);
  return rows[0];
}
