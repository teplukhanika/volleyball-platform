'use strict';

const config = require('../config');
const authService = require('../services/auth.service');

function buildSessionCookie(token, maxAgeSeconds) {
  const parts = [
    `${config.sessionCookieName}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`
  ];
  if (config.isProduction) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    const result = await authService.login({ email, password });
    const maxAgeSeconds = Math.floor(config.sessionDurationMs / 1000);
    res.setHeader('Set-Cookie', buildSessionCookie(result.token, maxAgeSeconds));
    return res.status(200).json({ admin: result.admin });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res) {
  return res.status(200).json({ admin: req.admin });
}

async function logout(req, res, next) {
  try {
    await authService.logout(req.admin.id);
    res.setHeader('Set-Cookie', buildSessionCookie('', 0));
    return res.status(200).json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  login,
  me,
  logout
};
