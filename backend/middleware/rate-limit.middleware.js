'use strict';

const config = require('../config');

const attemptsByIp = new Map();

function createLoginRateLimiter({
  windowMs = config.loginRateLimitWindowMs,
  maxAttempts = config.loginRateLimitMax
} = {}) {
  return function loginRateLimiter(req, res, next) {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const record = attemptsByIp.get(ip);

    if (!record || now > record.resetAt) {
      attemptsByIp.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= maxAttempts) {
      const msg = req.lang === 'en'
        ? 'Too many login attempts. Please try again in 15 minutes.'
        : 'Забагато спроб входу. Спробуйте ще раз через 15 хвилин.';
      return res.status(429).json({ error: msg });
    }

    record.count += 1;
    return next();
  };
}

function resetRateLimiterForTests() {
  attemptsByIp.clear();
}

module.exports = {
  createLoginRateLimiter,
  resetRateLimiterForTests
};
