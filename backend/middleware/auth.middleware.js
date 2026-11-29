'use strict';

const config = require('../config');
const authService = require('../services/auth.service');

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      out[key] = decodeURIComponent(val);
    }
  }
  return out;
}

function requireCustomHeader(req, res, next) {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return next();
  }
  if (req.headers['x-volleyball-request'] !== '1') {
    const msg = req.lang === 'en'
      ? 'Missing required request header.'
      : 'Відсутній обов’язковий заголовок запиту.';
    return res.status(403).json({ error: msg });
  }
  return next();
}

async function requireAdmin(req, res, next) {
  try {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies[config.sessionCookieName];
    if (!token) {
      const msg = req.lang === 'en' ? 'Unauthorized.' : 'Потрібна авторизація адміністратора.';
      return res.status(401).json({ error: msg });
    }

    const admin = await authService.getAdminBySessionToken(token);
    if (!admin) {
      const msg = req.lang === 'en' ? 'Session expired or invalid.' : 'Сесія недійсна або завершилася.';
      return res.status(401).json({ error: msg });
    }

    req.admin = admin;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  parseCookies,
  requireCustomHeader,
  requireAdmin
};
