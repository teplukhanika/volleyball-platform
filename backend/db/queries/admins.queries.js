'use strict';

async function findByEmail(db, email) {
  const { rows } = await db.query(
    `SELECT id, email, password_hash, display_name, session_token_hash, session_expires_at, last_login_at
     FROM admins
     WHERE email = $1`,
    [email]
  );
  return rows[0] || null;
}

async function findBySessionHash(db, sessionTokenHash) {
  const { rows } = await db.query(
    `SELECT id, email, display_name, session_expires_at, last_login_at
     FROM admins
     WHERE session_token_hash = $1
       AND session_expires_at > NOW()`,
    [sessionTokenHash]
  );
  return rows[0] || null;
}

async function createAdmin(db, { email, passwordHash, displayName }) {
  const { rows } = await db.query(
    `INSERT INTO admins (email, password_hash, display_name)
     VALUES ($1, $2, $3)
     RETURNING id, email, display_name, created_at`,
    [email, passwordHash, displayName]
  );
  return rows[0];
}

async function saveSession(db, { adminId, sessionTokenHash, expiresAt }) {
  await db.query(
    `UPDATE admins
     SET session_token_hash = $1,
         session_expires_at = $2,
         last_login_at = NOW(),
         updated_at = NOW()
     WHERE id = $3`,
    [sessionTokenHash, expiresAt, adminId]
  );
}

async function clearSession(db, adminId) {
  await db.query(
    `UPDATE admins
     SET session_token_hash = NULL,
         session_expires_at = NULL,
         updated_at = NOW()
     WHERE id = $1`,
    [adminId]
  );
}

module.exports = {
  findByEmail,
  findBySessionHash,
  createAdmin,
  saveSession,
  clearSession
};
