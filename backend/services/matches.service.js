'use strict';

const pool = require('../db/pool');
const matchesQueries = require('../db/queries/matches.queries');
const tournamentsQueries = require('../db/queries/tournaments.queries');
const statsQueries = require('../db/queries/stats.queries');
const rankingsService = require('./rankings.service');
const { createHttpError } = require('../utils/http-error');

const ALLOWED_STATUSES = new Set(['scheduled', 'live', 'finished', 'cancelled']);

function validateAndComputeSets({ sets, status, winSets, homeTeamId, awayTeamId }) {
  const list = Array.isArray(sets) ? sets : [];
  if (list.length === 0) {
    if (status === 'finished') {
      throw createHttpError(
        400,
        'Для завершеного матчу потрібно внести рахунок партій.',
        'Finished matches require set scores.'
      );
    }
    return { normalizedSets: [], homeSets: 0, awaySets: 0, winnerTeamId: null };
  }

  const maxSets = Math.min(5, winSets * 2 - 1);
  if (list.length > maxSets) {
    throw createHttpError(
      400,
      `Кількість партій не може перевищувати ${maxSets} для формату до ${winSets} перемог.`,
      `Number of sets cannot exceed ${maxSets} for best-of-${maxSets} format.`
    );
  }

  const normalizedSets = [];
  let homeSets = 0;
  let awaySets = 0;

  for (let i = 0; i < list.length; i += 1) {
    const raw = list[i];
    const setNumber = raw.setNumber !== undefined ? Number.parseInt(raw.setNumber, 10) : i + 1;
    const homePoints = Number.parseInt(raw.homePoints, 10);
    const awayPoints = Number.parseInt(raw.awayPoints, 10);

    if (setNumber !== i + 1) {
      throw createHttpError(
        400,
        'Номери партій мають іти послідовно без розривів, починаючи з 1.',
        'Set numbers must be sequential without gaps starting from 1.'
      );
    }
    if (!Number.isFinite(homePoints) || !Number.isFinite(awayPoints) || homePoints < 0 || awayPoints < 0) {
      throw createHttpError(400, 'Очки в партії мають бути невід’ємними цілими числами.', 'Set points must be non-negative integers.');
    }
    if (homePoints === awayPoints) {
      throw createHttpError(400, `У партії №${setNumber} не може бути нічиєї.`, `Set #${setNumber} cannot end in a tie.`);
    }

    if (homePoints > awayPoints) homeSets += 1;
    else awaySets += 1;

    normalizedSets.push({ setNumber, homePoints, awayPoints });
  }

  let winnerTeamId = null;
  if (status === 'finished') {
    if (homeSets < winSets && awaySets < winSets) {
      throw createHttpError(
        400,
        `Жодна команда не набрала ${winSets} виграних партій для завершення матчу.`,
        `Neither team reached ${winSets} won sets to finish the match.`
      );
    }
    if (homeSets > winSets || awaySets > winSets) {
      throw createHttpError(
        400,
        `Кількість виграних партій не може перевищувати ${winSets}.`,
        `Won sets cannot exceed ${winSets}.`
      );
    }
    winnerTeamId = homeSets > awaySets ? homeTeamId : awayTeamId;
  }

  return { normalizedSets, homeSets, awaySets, winnerTeamId };
}

async function listMatches({ view, division, season, limit, offset }) {
  const cleanView = view === 'schedule' || view === 'results' ? view : '';
  return matchesQueries.listMatches(pool, { view: cleanView, division: division === 'men' || division === 'women' ? division : '', season: String(season || '').trim(), limit, offset });
}

async function getMatchById(idRaw) {
  const id = Number.parseInt(idRaw, 10);
  if (!Number.isFinite(id)) {
    throw createHttpError(400, 'Некоректний ідентифікатор матчу.', 'Invalid match ID.');
  }
  const match = await matchesQueries.findMatchById(pool, id);
  if (!match) {
    throw createHttpError(404, 'Матч не знайдено.', 'Match not found.');
  }
  const [sets, playerStats] = await Promise.all([
    matchesQueries.listMatchSets(pool, id),
    statsQueries.getMatchPlayerStats(pool, id)
  ]);
  return { ...match, sets, playerStats };
}

async function createMatch(body) {
  const tournamentId = Number.parseInt(body?.tournamentId, 10);
  const homeTeamId = Number.parseInt(body?.homeTeamId, 10);
  const awayTeamId = Number.parseInt(body?.awayTeamId, 10);
  const scheduledAt = String(body?.scheduledAt || '').trim();
  const venue = body?.venue ? String(body.venue).trim() : null;
  const status = body?.status ? String(body.status).trim() : 'scheduled';

  if (!Number.isFinite(tournamentId) || !Number.isFinite(homeTeamId) || !Number.isFinite(awayTeamId) || !scheduledAt) {
    throw createHttpError(400, 'Турнір, обидві команди та дата/час матчу обов’язкові.', 'Tournament, both teams, and match date/time are required.');
  }
  if (homeTeamId === awayTeamId) {
    throw createHttpError(400, 'Команда не може грати сама проти себе.', 'Home and away teams must be different.');
  }
  if (!ALLOWED_STATUSES.has(status)) {
    throw createHttpError(400, 'Некоректний статус матчу.', 'Invalid match status.');
  }

  const tournament = await tournamentsQueries.findTournamentById(pool, tournamentId);
  if (!tournament) {
    throw createHttpError(404, 'Турнір не знайдено.', 'Tournament not found.');
  }

  const [homeReg, awayReg] = await Promise.all([
    tournamentsQueries.isTeamInTournament(pool, tournamentId, homeTeamId),
    tournamentsQueries.isTeamInTournament(pool, tournamentId, awayTeamId)
  ]);
  if (!homeReg || !awayReg) {
    throw createHttpError(
      400,
      'Обидві команди мають бути заявлені в обраний турнір перед створенням матчу.',
      'Both teams must be registered in the selected tournament before creating a match.'
    );
  }

  const { normalizedSets, homeSets, awaySets, winnerTeamId } = validateAndComputeSets({
    sets: body?.sets,
    status,
    winSets: tournament.win_sets,
    homeTeamId,
    awayTeamId
  });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const matchId = await matchesQueries.createMatch(client, {
      tournamentId,
      homeTeamId,
      awayTeamId,
      scheduledAt,
      venue,
      status,
      homeSets,
      awaySets,
      winnerTeamId
    });
    if (normalizedSets.length > 0) {
      await matchesQueries.replaceMatchSets(client, matchId, normalizedSets);
    }
    await rankingsService.recalculateAllRankings(client);
    await client.query('COMMIT');
    return getMatchById(matchId);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function updateMatch(idRaw, body) {
  const matchId = Number.parseInt(idRaw, 10);
  if (!Number.isFinite(matchId)) {
    throw createHttpError(400, 'Некоректний ідентифікатор матчу.', 'Invalid match ID.');
  }

  const existing = await matchesQueries.findMatchById(pool, matchId);
  if (!existing) {
    throw createHttpError(404, 'Матч не знайдено.', 'Match not found.');
  }

  const scheduledAt = body?.scheduledAt ? String(body.scheduledAt).trim() : existing.scheduled_at;
  const venue = body?.venue !== undefined ? (body.venue ? String(body.venue).trim() : null) : existing.venue;
  const status = body?.status ? String(body.status).trim() : existing.status;

  if (!ALLOWED_STATUSES.has(status)) {
    throw createHttpError(400, 'Некоректний статус матчу.', 'Invalid match status.');
  }

  const hasSetsField = Array.isArray(body?.sets);
  const existingSets = hasSetsField
    ? body.sets
    : (await matchesQueries.listMatchSets(pool, matchId)).map((s) => ({
        setNumber: s.set_number,
        homePoints: s.home_points,
        awayPoints: s.away_points
      }));

  const { normalizedSets, homeSets, awaySets, winnerTeamId } = validateAndComputeSets({
    sets: status === 'cancelled' ? [] : existingSets,
    status,
    winSets: existing.win_sets,
    homeTeamId: existing.home_team_id,
    awayTeamId: existing.away_team_id
  });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await matchesQueries.updateMatch(client, matchId, {
      scheduledAt,
      venue,
      status,
      homeSets,
      awaySets,
      winnerTeamId
    });
    if (hasSetsField || status === 'cancelled') {
      await matchesQueries.replaceMatchSets(client, matchId, normalizedSets);
    }
    await rankingsService.recalculateAllRankings(client);
    await client.query('COMMIT');
    return getMatchById(matchId);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function deleteMatch(idRaw) {
  const matchId = Number.parseInt(idRaw, 10);
  if (!Number.isFinite(matchId)) {
    throw createHttpError(400, 'Некоректний ідентифікатор матчу.', 'Invalid match ID.');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const deleted = await matchesQueries.deleteMatch(client, matchId);
    if (!deleted) {
      throw createHttpError(404, 'Матч не знайдено.', 'Match not found.');
    }
    await rankingsService.recalculateAllRankings(client);
    await client.query('COMMIT');
    return { ok: true };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  validateAndComputeSets,
  listMatches,
  getMatchById,
  createMatch,
  updateMatch,
  deleteMatch
};
