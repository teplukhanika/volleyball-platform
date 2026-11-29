'use strict';

const pool = require('../db/pool');
const tournamentsQueries = require('../db/queries/tournaments.queries');
const teamsQueries = require('../db/queries/teams.queries');
const { generateUniqueSlug } = require('../utils/slug');
const { createHttpError } = require('../utils/http-error');

const ALLOWED_STATUSES = new Set(['draft', 'scheduled', 'ongoing', 'finished']);

function normalizeTournamentInput(body) {
  const name = String(body?.name || '').trim();
  const season = String(body?.season || '').trim();
  const startDate = String(body?.startDate || '').trim();
  if (!name || !season || !startDate) {
    throw createHttpError(
      400,
      'Назва, сезон і дата початку турніру обов’язкові.',
      'Tournament name, season, and start date are required.'
    );
  }

  const endDate = body?.endDate ? String(body.endDate).trim() : null;
  if (endDate && endDate < startDate) {
    throw createHttpError(
      400,
      'Дата завершення не може бути раніше дати початку.',
      'End date cannot be earlier than start date.'
    );
  }

  const status = body?.status ? String(body.status).trim() : 'draft';
  if (!ALLOWED_STATUSES.has(status)) {
    throw createHttpError(400, 'Некоректний статус турніру.', 'Invalid tournament status.');
  }

  const location = body?.location ? String(body.location).trim() : null;

  let winSets = 3;
  if (body?.winSets !== undefined && body?.winSets !== null && body?.winSets !== '') {
    const parsed = Number.parseInt(body.winSets, 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 5) {
      throw createHttpError(400, 'Кількість партій до перемоги має бути від 1 до 5.', 'winSets must be between 1 and 5.');
    }
    winSets = parsed;
  }

  return { name, season, startDate, endDate, status, location, winSets };
}

async function listSeasons({ division }) {
  return tournamentsQueries.listSeasons(pool, { division: division === 'men' || division === 'women' ? division : '' });
}

async function listTournaments({ status, division, season, limit, offset }) {
  const cleanStatus = String(status || '').trim();
  if (cleanStatus && !ALLOWED_STATUSES.has(cleanStatus)) {
    throw createHttpError(400, 'Некоректний фільтр статусу.', 'Invalid status filter.');
  }
  return tournamentsQueries.listTournaments(pool, { status: cleanStatus, division: division === 'men' || division === 'women' ? division : '', season: String(season || '').trim(), limit, offset });
}

async function getTournamentBySlug(slug) {
  const tournament = await tournamentsQueries.findTournamentBySlug(pool, slug);
  if (!tournament) {
    throw createHttpError(404, 'Турнір не знайдено.', 'Tournament not found.');
  }
  const [teams, matches] = await Promise.all([
    tournamentsQueries.listTournamentTeams(pool, tournament.id),
    tournamentsQueries.listTournamentMatches(pool, tournament.id)
  ]);
  return { ...tournament, teams, matches };
}

async function listTournamentTeamsAdmin(tournamentIdRaw) {
  const id = Number.parseInt(tournamentIdRaw, 10);
  if (!Number.isFinite(id)) {
    throw createHttpError(400, 'Некоректний ідентифікатор турніру.', 'Invalid tournament ID.');
  }
  const tournament = await tournamentsQueries.findTournamentById(pool, id);
  if (!tournament) {
    throw createHttpError(404, 'Турнір не знайдено.', 'Tournament not found.');
  }
  const teams = await tournamentsQueries.listTournamentTeams(pool, id);
  return { tournament, teams };
}

async function createTournament(body) {
  const data = normalizeTournamentInput(body);
  const slug = await generateUniqueSlug(
    [data.name, data.season],
    (candidate) => tournamentsQueries.slugExists(pool, candidate)
  );
  return tournamentsQueries.createTournament(pool, { ...data, slug });
}

async function updateTournament(idRaw, body) {
  const id = Number.parseInt(idRaw, 10);
  if (!Number.isFinite(id)) {
    throw createHttpError(400, 'Некоректний ідентифікатор турніру.', 'Invalid tournament ID.');
  }
  const existing = await tournamentsQueries.findTournamentById(pool, id);
  if (!existing) {
    throw createHttpError(404, 'Турнір не знайдено.', 'Tournament not found.');
  }
  const data = normalizeTournamentInput({
    name: body?.name ?? existing.name,
    season: body?.season ?? existing.season,
    startDate: body?.startDate ?? String(existing.start_date).slice(0, 10),
    endDate: body?.endDate !== undefined ? body.endDate : (existing.end_date ? String(existing.end_date).slice(0, 10) : null),
    status: body?.status ?? existing.status,
    location: body?.location !== undefined ? body.location : existing.location,
    winSets: body?.winSets !== undefined ? body.winSets : existing.win_sets
  });
  return tournamentsQueries.updateTournament(pool, id, data);
}

async function registerTeam(tournamentIdRaw, body) {
  const tournamentId = Number.parseInt(tournamentIdRaw, 10);
  const teamId = Number.parseInt(body?.teamId, 10);
  if (!Number.isFinite(tournamentId) || !Number.isFinite(teamId)) {
    throw createHttpError(400, 'Вкажіть коректний турнір і команду.', 'Valid tournament and team are required.');
  }

  const [tournament, team] = await Promise.all([
    tournamentsQueries.findTournamentById(pool, tournamentId),
    teamsQueries.findTeamById(pool, teamId)
  ]);
  if (!tournament) throw createHttpError(404, 'Турнір не знайдено.', 'Tournament not found.');
  if (!team) throw createHttpError(404, 'Команду не знайдено.', 'Team not found.');

  let seed = null;
  if (body?.seed !== undefined && body?.seed !== null && body?.seed !== '') {
    const parsed = Number.parseInt(body.seed, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      throw createHttpError(400, 'Посів має бути додатним числом.', 'Seed must be a positive integer.');
    }
    seed = parsed;
  }

  try {
    return await tournamentsQueries.registerTeam(pool, { tournamentId, teamId, seed });
  } catch (err) {
    if (err.code === '23505') {
      throw createHttpError(409, 'Команда вже заявлена на цей турнір.', 'Team is already registered in this tournament.');
    }
    throw err;
  }
}

async function unregisterTeam(tournamentIdRaw, teamIdRaw) {
  const tournamentId = Number.parseInt(tournamentIdRaw, 10);
  const teamId = Number.parseInt(teamIdRaw, 10);
  if (!Number.isFinite(tournamentId) || !Number.isFinite(teamId)) {
    throw createHttpError(400, 'Некоректні параметри запиту.', 'Invalid parameters.');
  }

  const matchesCount = await tournamentsQueries.countTeamMatchesInTournament(pool, tournamentId, teamId);
  if (matchesCount > 0) {
    throw createHttpError(
      409,
      'Не можна зняти команду з турніру, у якому вже є матчі за її участю.',
      'Cannot remove a team that already has matches in this tournament.'
    );
  }

  const removed = await tournamentsQueries.unregisterTeam(pool, { tournamentId, teamId });
  if (!removed) {
    throw createHttpError(404, 'Заявку команди не знайдено.', 'Team registration not found.');
  }
  return { ok: true };
}

module.exports = {
  listSeasons,
  listTournaments,
  getTournamentBySlug,
  listTournamentTeamsAdmin,
  createTournament,
  updateTournament,
  registerTeam,
  unregisterTeam
};
