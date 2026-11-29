'use strict';

const dotenv = require('dotenv');
dotenv.config();

const config = {
  port: Number.parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  databaseUrl: process.env.DATABASE_URL || '',
  sessionCookieName: 'vp_admin_session',
  sessionDurationMs: 12 * 60 * 60 * 1000, // 12 годин
  loginRateLimitWindowMs: 15 * 60 * 1000, // 15 хвилин
  loginRateLimitMax: 10
};

module.exports = config;
