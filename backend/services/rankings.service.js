'use strict';

const pool = require('../db/pool');
const rankingsQueries = require('../db/queries/rankings.queries');

// Погоджені формули рейтингу:
// Команда: wins * 3 + losses * (-1) + set_difference
// Гравець: attacks * 1 + blocks * 2 + aces * 2 - errors_total * 1 + wins * 3 + losses * (-1)
function computeTeamRating({ wins, losses, setDifference }) {
  return wins * 3 + losses * -1 + setDifference;
}

function computePlayerRating({ attacks, blocks, aces, errorsTotal, wins, losses }) {
  return attacks * 1 + blocks * 2 + aces * 2 - errorsTotal * 1 + wins * 3 + losses * -1;
}

function aggregateTeamRankings(matches, sets) {
  const pointsByMatch = new Map();
  for (const s of sets) {
    const key = String(s.match_id);
    const acc = pointsByMatch.get(key) || { home: 0, away: 0 };
    acc.home += Number(s.home_points) || 0;
    acc.away += Number(s.away_points) || 0;
    pointsByMatch.set(key, acc);
  }

  const byTeam = new Map();
  const ensure = (teamId) => {
    const key = String(teamId);
    if (!byTeam.has(key)) {
      byTeam.set(key, {
        teamId: Number(teamId),
        matchesPlayed: 0,
        wins: 0,
        losses: 0,
        setsWon: 0,
        setsLost: 0,
        setDifference: 0,
        pointsFor: 0,
        pointsAgainst: 0,
        ratingValue: 0
      });
    }
    return byTeam.get(key);
  };

  for (const m of matches) {
    const home = ensure(m.home_team_id);
    const away = ensure(m.away_team_id);
    const pts = pointsByMatch.get(String(m.id)) || { home: 0, away: 0 };
    const homeSets = Number(m.home_sets) || 0;
    const awaySets = Number(m.away_sets) || 0;

    home.matchesPlayed += 1;
    away.matchesPlayed += 1;
    home.setsWon += homeSets;
    home.setsLost += awaySets;
    away.setsWon += awaySets;
    away.setsLost += homeSets;
    home.pointsFor += pts.home;
    home.pointsAgainst += pts.away;
    away.pointsFor += pts.away;
    away.pointsAgainst += pts.home;

    if (String(m.winner_team_id) === String(m.home_team_id)) {
      home.wins += 1;
      away.losses += 1;
    } else if (String(m.winner_team_id) === String(m.away_team_id)) {
      away.wins += 1;
      home.losses += 1;
    }
  }

  const rows = [];
  for (const r of byTeam.values()) {
    r.setDifference = r.setsWon - r.setsLost;
    r.ratingValue = computeTeamRating(r);
    rows.push(r);
  }
  return rows;
}

function aggregatePlayerRankings(statRows) {
  const byPlayer = new Map();

  for (const row of statRows) {
    const key = String(row.player_id);
    if (!byPlayer.has(key)) {
      byPlayer.set(key, {
        playerId: Number(row.player_id),
        matchesPlayed: 0,
        wins: 0,
        losses: 0,
        attacks: 0,
        attackErrors: 0,
        blocks: 0,
        aces: 0,
        serviceErrors: 0,
        errorsTotal: 0,
        ratingValue: 0
      });
    }
    const acc = byPlayer.get(key);
    acc.matchesPlayed += 1;
    acc.attacks += Number(row.attacks) || 0;
    acc.attackErrors += Number(row.attack_errors) || 0;
    acc.blocks += Number(row.blocks) || 0;
    acc.aces += Number(row.aces) || 0;
    acc.serviceErrors += Number(row.service_errors) || 0;

    if (row.winner_team_id != null) {
      if (String(row.winner_team_id) === String(row.team_id)) acc.wins += 1;
      else acc.losses += 1;
    }
  }

  const rows = [];
  for (const r of byPlayer.values()) {
    r.errorsTotal = r.attackErrors + r.serviceErrors;
    r.ratingValue = computePlayerRating(r);
    rows.push(r);
  }
  return rows;
}

async function recalculateAllRankings(dbClient = pool) {
  const { matches, sets } = await rankingsQueries.getFinishedMatchesWithSets(dbClient);
  const statRows = await rankingsQueries.getFinishedPlayerMatchStats(dbClient);

  const teamRows = aggregateTeamRankings(matches, sets);
  const playerRows = aggregatePlayerRankings(statRows);

  await rankingsQueries.replaceTeamRankings(dbClient, teamRows);
  await rankingsQueries.replacePlayerRankings(dbClient, playerRows);
}

async function listTeamRankings({ division, limit, offset }) {
  return rankingsQueries.listTeamRankings(pool, { division: division === 'men' || division === 'women' ? division : '', limit, offset });
}

async function listPlayerRankings({ division, limit, offset }) {
  return rankingsQueries.listPlayerRankings(pool, { division: division === 'men' || division === 'women' ? division : '', limit, offset });
}

module.exports = {
  computeTeamRating,
  computePlayerRating,
  aggregateTeamRankings,
  aggregatePlayerRankings,
  recalculateAllRankings,
  listTeamRankings,
  listPlayerRankings
};
