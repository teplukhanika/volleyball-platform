'use strict';

const pool = require('../db/pool');
const config = require('../config');
const adminsQueries = require('../db/queries/admins.queries');
const {
  verifyPassword,
  generateSessionToken,
  hashSessionToken
} = require('../utils/password');

function createAuthError(statusCode, uk, en) {
  const err = new Error(uk);
  err.statusCode = statusCode;
  err.publicMessage = { uk, en };
  return err;
}

async function login({ email, password }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const rawPassword = String(password || '');

  if (!normalizedEmail || !rawPassword) {
    throw createAuthError(401, 'Невірна пошта або пароль.', 'Invalid email or password.');
  }

  const admin = await adminsQueries.findByEmail(pool, normalizedEmail);
  if (!admin) {
    throw createAuthError(401, 'Невірна пошта або пароль.', 'Invalid email or password.');
  }

  const valid = await verifyPassword(rawPassword, admin.password_hash);
  if (!valid) {
    throw createAuthError(401, 'Невірна пошта або пароль.', 'Invalid email or password.');
  }

  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + config.sessionDurationMs);

  await adminsQueries.saveSession(pool, {
    adminId: admin.id,
    sessionTokenHash: tokenHash,
    expiresAt
  });

  return {
    token,
    expiresAt,
    admin: {
      id: admin.id,
      email: admin.email,
      displayName: admin.display_name
    }
  };
}

async function getAdminBySessionToken(token) {
  if (!token) return null;
  const tokenHash = hashSessionToken(token);
  const row = await adminsQueries.findBySessionHash(pool, tokenHash);
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    lastLoginAt: row.last_login_at
  };
}

async function logout(adminId) {
  await adminsQueries.clearSession(pool, adminId);
}

module.exports = {
  login,
  getAdminBySessionToken,
  logout
};
