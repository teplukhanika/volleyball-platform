'use strict';

const dotenv = require('dotenv');
dotenv.config();

const pool = require('./pool');
const { hashPassword } = require('../utils/password');
const adminsQueries = require('./queries/admins.queries');

async function main() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  const displayName = (process.env.ADMIN_NAME || 'Адміністратор').trim();

  if (!email || !email.includes('@')) {
    throw new Error('Вкажіть коректний ADMIN_EMAIL у .env');
  }
  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD у .env має містити щонайменше 8 символів');
  }

  const existing = await adminsQueries.findByEmail(pool, email);
  if (existing) {
    console.log(`[create-admin] Адміністратор ${email} вже існує (id=${existing.id}).`);
    return;
  }

  const passwordHash = await hashPassword(password);
  const created = await adminsQueries.createAdmin(pool, {
    email,
    passwordHash,
    displayName
  });

  console.log(`[create-admin] Створено адміністратора: ${created.email} (${created.display_name}, id=${created.id})`);
}

main()
  .catch((err) => {
    console.error('[create-admin] Помилка:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
