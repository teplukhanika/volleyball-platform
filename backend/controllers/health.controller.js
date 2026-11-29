'use strict';

const pool = require('../db/pool');

async function health(_req, res) {
  try {
    await pool.query('SELECT 1');
    return res.status(200).json({ status: 'ok', database: 'connected' });
  } catch (_err) {
    return res.status(200).json({ status: 'ok', database: 'disconnected' });
  }
}

module.exports = { health };
