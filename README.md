# Волейбольна платформа — Поставка 1 (Етапи 1–3)

Включає:
- **Етап 1:** повний каркас (`frontend/`, `backend/`, `database/migrations/`), Express-сервер із чистими маршрутами, CSS-токени (світла й темна теми), локалізацію UA/EN, спільну адаптивну шапку та порожні стани.
- **Етап 2:** міграцію `database/migrations/001_schema.sql` (усі 11 таблиць, ключі, перевірки `CHECK`, `ON DELETE RESTRICT/CASCADE`, індекси) + пул PostgreSQL і генератор `slug` із українською транслітерацією.
- **Етап 3:** безпечну авторизацію адміністратора (`crypto.scrypt`, `HttpOnly` + `SameSite=Lax` cookie-сесія на 12 год, заголовок `X-Volleyball-Request`, rate-limit 10 спроб / 15 хв, захист `/api/v1/admin/*`).

## Швидкий запуск локально

1. Встановіть залежності (потрібен Node.js 18+ і запущений PostgreSQL):
   ```bash
   npm install
   ```
2. Створіть базу даних у PostgreSQL, наприклад `volleyball_platform`:
   ```sql
   CREATE DATABASE volleyball_platform;
   ```
3. Скопіюйте `.env.example` у `.env` і впишіть свій `DATABASE_URL` та дані першого адміністратора.
4. Застосуйте міграцію схеми бази даних:
   ```bash
   npm run migrate
   ```
5. Створіть першого адміністратора:
   ```bash
   npm run create-admin
   ```
6. Запустіть сервер:
   ```bash
   npm start
   ```
7. Відкрийте в браузері:
   - Публічна частина: `http://localhost:3000`
   - Вхід адміністратора: `http://localhost:3000/admin/login`

## Локальні шрифти (опціонально)

Стилі вже налаштовані на `Barlow Condensed` (заголовки та числа таблиць) і `Manrope` (основний текст) із локальної папки `frontend/fonts/` (плюс коректні системні fallback-шрифти). Щоб підключити файли `.woff2` локально без CDN, завантажте `BarlowCondensed-SemiBold.woff2`, `BarlowCondensed-Bold.woff2`, `Manrope-Regular.woff2`, `Manrope-Medium.woff2`, `Manrope-SemiBold.woff2` у `frontend/fonts/`.
