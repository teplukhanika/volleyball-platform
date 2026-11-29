'use strict';

const pool = require('../db/pool');
const playersQueries = require('../db/queries/players.queries');
const { generateUniqueSlug } = require('../utils/slug');
const { createHttpError } = require('../utils/http-error');

const ALLOWED_POSITIONS = new Set(['outside', 'opposite', 'setter', 'middle', 'libero']);

function normalizePlayerInput(body) {
  const firstName = String(body?.firstName || '').trim();
  const lastName = String(body?.lastName || '').trim();
  if (!firstName || !lastName) {
    throw createHttpError(
      400,
      'Ім’я та прізвище гравця обов’язкові.',
      'Player first name and last name are required.'
    );
  }

  const position = body?.position ? String(body.position).trim() : null;
  if (position && !ALLOWED_POSITIONS.has(position)) {
    throw createHttpError(400, 'Некоректне амплуа гравця.', 'Invalid player position.');
  }

  let heightCm = null;
  if (body?.heightCm !== undefined && body?.heightCm !== null && body?.heightCm !== '') {
    const parsed = Number.parseInt(body.heightCm, 10);
    if (!Number.isFinite(parsed) || parsed < 120 || parsed > 250) {
      throw createHttpError(400, 'Зріст має бути в межах 120–250 см.', 'Height must be between 120 and 250 cm.');
    }
    heightCm = parsed;
  }

  const birthDate = body?.birthDate ? String(body.birthDate).trim() : null;
  const photoUrl = body?.photoUrl ? String(body.photoUrl).trim() : null;
  const bio = body?.bio ? String(body.bio).trim() : null;

  return { firstName, lastName, birthDate, position, heightCm, photoUrl, bio };
}

async function listPlayers({ search, division, limit, offset }) {
  return playersQueries.listPlayers(pool, {
    search: String(search || '').trim(),
    division: division === 'men' || division === 'women' ? division : '',
    limit,
    offset
  });
}

async function getPlayerBySlug(slug) {
  const player = await playersQueries.findPlayerBySlug(pool, slug);
  if (!player) {
    throw createHttpError(404, 'Гравця не знайдено.', 'Player not found.');
  }
  const [teamHistory, recentMatches] = await Promise.all([
    playersQueries.listPlayerHistory(pool, player.id),
    playersQueries.listPlayerRecentMatches(pool, player.id, 10)
  ]);
  return { ...player, teamHistory, recentMatches };
}

async function createPlayer(body) {
  const data = normalizePlayerInput(body);
  const slug = await generateUniqueSlug(
    [data.firstName, data.lastName],
    (candidate) => playersQueries.slugExists(pool, candidate)
  );
  return playersQueries.createPlayer(pool, { ...data, slug });
}

async function updatePlayer(id, body) {
  const playerId = Number.parseInt(id, 10);
  if (!Number.isFinite(playerId)) {
    throw createHttpError(400, 'Некоректний ідентифікатор гравця.', 'Invalid player ID.');
  }
  const existing = await playersQueries.findPlayerById(pool, playerId);
  if (!existing) {
    throw createHttpError(404, 'Гравця не знайдено.', 'Player not found.');
  }
  const data = normalizePlayerInput({
    firstName: body?.firstName ?? existing.first_name,
    lastName: body?.lastName ?? existing.last_name,
    birthDate: body?.birthDate !== undefined ? body.birthDate : existing.birth_date,
    position: body?.position !== undefined ? body.position : existing.position,
    heightCm: body?.heightCm !== undefined ? body.heightCm : existing.height_cm,
    photoUrl: body?.photoUrl !== undefined ? body.photoUrl : existing.photo_url,
    bio: body?.bio !== undefined ? body.bio : existing.bio
  });
  return playersQueries.updatePlayer(pool, playerId, data);
}

module.exports = {
  listPlayers,
  getPlayerBySlug,
  createPlayer,
  updatePlayer
};
