'use strict';

const pool = require('../db/pool');
const statsQueries = require('../db/queries/stats.queries');
const matchesQueries = require('../db/queries/matches.queries');
const playersQueries = require('../db/queries/players.queries');
const rankingsService = require('./rankings.service');
const { createHttpError } = require('../utils/http-error');

function parseNonNegInt(val, fieldName) {
  const n = Number.parseInt(val ?? 0, 10);
  if (!Number.isFinite(n) || n < 0) {
    throw createHttpError(
      400,
      `Показник "${fieldName}" має бути невід’ємним цілим числом.`,
      `Stat "${fieldName}" must be a non-negative integer.`
    );
  }
  return n;
}

async function getPlayerStatsBySlug(slug) {
  const player = await playersQueries.findPlayerBySlug(pool, slug);
  if (!player) {
    throw createHttpError(404, 'Гравця не знайдено.', 'Player not found.');
  }
  const [summary, matches] = await Promise.all([
    statsQueries.getPlayerRankingRow(pool, player.id),
    statsQueries.listAllPlayerMatchStats(pool, player.id)
  ]);

  return {
    player,
    summary: summary || {
      matches_played: 0,
      wins: 0,
      losses: 0,
      attacks: 0,
      attack_errors: 0,
      blocks: 0,
      aces: 0,
      service_errors: 0,
      errors_total: 0,
      rating_value: null
    },
    matches
  };
}

async function getMatchStatsAdmin(matchIdRaw) {
  const matchId = Number.parseInt(matchIdRaw, 10);
  if (!Number.isFinite(matchId)) {
    throw createHttpError(400, 'Некоректний ідентифікатор матчу.', 'Invalid match ID.');
  }
  const match = await matchesQueries.findMatchById(pool, matchId);
  if (!match) {
    throw createHttpError(404, 'Матч не знайдено.', 'Match not found.');
  }

  const [homeRoster, awayRoster, existingStats] = await Promise.all([
    statsQueries.listEligiblePlayersForTeamOnDate(pool, match.home_team_id, match.scheduled_at),
    statsQueries.listEligiblePlayersForTeamOnDate(pool, match.away_team_id, match.scheduled_at),
    statsQueries.getMatchPlayerStats(pool, matchId)
  ]);

  return { match, homeRoster, awayRoster, stats: existingStats };
}

async function replaceMatchPlayerStats(matchIdRaw, body) {
  const matchId = Number.parseInt(matchIdRaw, 10);
  if (!Number.isFinite(matchId)) {
    throw createHttpError(400, 'Некоректний ідентифікатор матчу.', 'Invalid match ID.');
  }

  const match = await matchesQueries.findMatchById(pool, matchId);
  if (!match) {
    throw createHttpError(404, 'Матч не знайдено.', 'Match not found.');
  }

  const rawList = Array.isArray(body?.stats) ? body.stats : [];
  const seenPlayers = new Set();
  const normalized = [];

  for (const item of rawList) {
    const playerId = Number.parseInt(item?.playerId, 10);
    const teamId = Number.parseInt(item?.teamId, 10);
    if (!Number.isFinite(playerId) || !Number.isFinite(teamId)) {
      throw createHttpError(400, 'Для кожного рядка статистики потрібні playerId і teamId.', 'Each stat row requires playerId and teamId.');
    }
    if (seenPlayers.has(playerId)) {
      throw createHttpError(400, 'Один гравець не може повторюватись двічі в одному матчі.', 'Duplicate player in match stats.');
    }
    seenPlayers.add(playerId);

    if (String(teamId) !== String(match.home_team_id) && String(teamId) !== String(match.away_team_id)) {
      throw createHttpError(400, 'Команда гравця не бере участі в цьому матчі.', 'Player team is not a participant in this match.');
    }

    const isMember = await statsQueries.isPlayerMemberOnDate(pool, {
      playerId,
      teamId,
      matchDateIso: match.scheduled_at
    });
    if (!isMember) {
      throw createHttpError(
        400,
        `Гравець (ID ${playerId}) не входив до складу обраної команди на дату матчу.`,
        `Player (ID ${playerId}) was not on the selected team roster on the match date.`
      );
    }

    normalized.push({
      playerId,
      teamId,
      attacks: parseNonNegInt(item.attacks, 'attacks'),
      attackErrors: parseNonNegInt(item.attackErrors, 'attackErrors'),
      blocks: parseNonNegInt(item.blocks, 'blocks'),
      aces: parseNonNegInt(item.aces, 'aces'),
      serviceErrors: parseNonNegInt(item.serviceErrors, 'serviceErrors')
    });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await statsQueries.replaceMatchPlayerStats(client, matchId, normalized);
    await rankingsService.recalculateAllRankings(client);
    await client.query('COMMIT');
    return statsQueries.getMatchPlayerStats(pool, matchId);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  getPlayerStatsBySlug,
  getMatchStatsAdmin,
  replaceMatchPlayerStats
};
