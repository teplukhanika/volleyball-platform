'use strict';

const pool = require('../db/pool');
const teamsQueries = require('../db/queries/teams.queries');
const playersQueries = require('../db/queries/players.queries');
const { generateUniqueSlug } = require('../utils/slug');
const { createHttpError } = require('../utils/http-error');

function normalizeTeamInput(body) {
  const name = String(body?.name || '').trim();
  if (!name) {
    throw createHttpError(400, 'Назва команди обов’язкова.', 'Team name is required.');
  }
  const city = body?.city ? String(body.city).trim() : null;
  const logoUrl = body?.logoUrl ? String(body.logoUrl).trim() : null;

  let foundedYear = null;
  if (body?.foundedYear !== undefined && body?.foundedYear !== null && body?.foundedYear !== '') {
    const parsed = Number.parseInt(body.foundedYear, 10);
    if (!Number.isFinite(parsed) || parsed < 1895 || parsed > 2100) {
      throw createHttpError(400, 'Рік заснування має бути в межах 1895–2100.', 'Founded year must be between 1895 and 2100.');
    }
    foundedYear = parsed;
  }

  return { name, city, logoUrl, foundedYear };
}

async function listTeams({ division, limit, offset }) {
  return teamsQueries.listTeams(pool, { division: division === 'men' || division === 'women' ? division : '', limit, offset });
}

async function getTeamBySlug(slug) {
  const team = await teamsQueries.findTeamBySlug(pool, slug);
  if (!team) {
    throw createHttpError(404, 'Команду не знайдено.', 'Team not found.');
  }
  const [roster, tournaments, matches] = await Promise.all([
    teamsQueries.listTeamMembers(pool, team.id, true),
    teamsQueries.listTeamTournaments(pool, team.id),
    teamsQueries.listTeamMatches(pool, team.id, 20)
  ]);
  return { ...team, roster, tournaments, matches };
}

async function listTeamMembersAdmin(teamId) {
  const id = Number.parseInt(teamId, 10);
  if (!Number.isFinite(id)) {
    throw createHttpError(400, 'Некоректний ідентифікатор команди.', 'Invalid team ID.');
  }
  const team = await teamsQueries.findTeamById(pool, id);
  if (!team) {
    throw createHttpError(404, 'Команду не знайдено.', 'Team not found.');
  }
  const members = await teamsQueries.listTeamMembers(pool, id, false);
  return { team, members };
}

async function createTeam(body) {
  const data = normalizeTeamInput(body);
  const slug = await generateUniqueSlug(
    data.name,
    (candidate) => teamsQueries.slugExists(pool, candidate)
  );
  try {
    return await teamsQueries.createTeam(pool, { ...data, slug });
  } catch (err) {
    if (err.code === '23505') {
      throw createHttpError(409, 'Команда з такою назвою вже існує.', 'A team with this name already exists.');
    }
    throw err;
  }
}

async function updateTeam(id, body) {
  const teamId = Number.parseInt(id, 10);
  if (!Number.isFinite(teamId)) {
    throw createHttpError(400, 'Некоректний ідентифікатор команди.', 'Invalid team ID.');
  }
  const existing = await teamsQueries.findTeamById(pool, teamId);
  if (!existing) {
    throw createHttpError(404, 'Команду не знайдено.', 'Team not found.');
  }
  const data = normalizeTeamInput({
    name: body?.name ?? existing.name,
    city: body?.city !== undefined ? body.city : existing.city,
    logoUrl: body?.logoUrl !== undefined ? body.logoUrl : existing.logo_url,
    foundedYear: body?.foundedYear !== undefined ? body.foundedYear : existing.founded_year
  });
  try {
    return await teamsQueries.updateTeam(pool, teamId, data);
  } catch (err) {
    if (err.code === '23505') {
      throw createHttpError(409, 'Команда з такою назвою вже існує.', 'A team with this name already exists.');
    }
    throw err;
  }
}

async function addTeamMember(teamIdRaw, body) {
  const teamId = Number.parseInt(teamIdRaw, 10);
  const playerId = Number.parseInt(body?.playerId, 10);
  if (!Number.isFinite(teamId) || !Number.isFinite(playerId)) {
    throw createHttpError(400, 'Вкажіть коректну команду і гравця.', 'Valid team and player are required.');
  }

  const [team, player] = await Promise.all([
    teamsQueries.findTeamById(pool, teamId),
    playersQueries.findPlayerById(pool, playerId)
  ]);
  if (!team) throw createHttpError(404, 'Команду не знайдено.', 'Team not found.');
  if (!player) throw createHttpError(404, 'Гравця не знайдено.', 'Player not found.');

  const joinedOn = String(body?.joinedOn || new Date().toISOString().slice(0, 10)).trim();
  const role = body?.role ? String(body.role).trim() : null;

  let jerseyNumber = null;
  if (body?.jerseyNumber !== undefined && body?.jerseyNumber !== null && body?.jerseyNumber !== '') {
    const parsed = Number.parseInt(body.jerseyNumber, 10);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 99) {
      throw createHttpError(400, 'Ігровий номер має бути від 0 до 99.', 'Jersey number must be between 0 and 99.');
    }
    jerseyNumber = parsed;
  }

  try {
    return await teamsQueries.addTeamMember(pool, { teamId, playerId, role, jerseyNumber, joinedOn });
  } catch (err) {
    if (err.code === '23505') {
      throw createHttpError(
        409,
        'Цей гравець уже входить до активного складу команди. Спочатку закрийте попередній період участі.',
        'This player already has an active team membership. Close their previous stint first.'
      );
    }
    throw err;
  }
}

async function closeTeamMember(teamIdRaw, membershipIdRaw, body) {
  const teamId = Number.parseInt(teamIdRaw, 10);
  const membershipId = Number.parseInt(membershipIdRaw, 10);
  if (!Number.isFinite(teamId) || !Number.isFinite(membershipId)) {
    throw createHttpError(400, 'Некоректні параметри запиту.', 'Invalid parameters.');
  }
  const leftOn = String(body?.leftOn || new Date().toISOString().slice(0, 10)).trim();
  try {
    const updated = await teamsQueries.closeTeamMember(pool, { teamId, membershipId, leftOn });
    if (!updated) {
      throw createHttpError(404, 'Запис складу не знайдено.', 'Roster membership not found.');
    }
    return updated;
  } catch (err) {
    if (err.code === '23514') {
      throw createHttpError(
        400,
        'Дата завершення не може бути раніше дати приєднання.',
        'Leave date cannot be earlier than join date.'
      );
    }
    throw err;
  }
}

module.exports = {
  listTeams,
  getTeamBySlug,
  listTeamMembersAdmin,
  createTeam,
  updateTeam,
  addTeamMember,
  closeTeamMember
};
