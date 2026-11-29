'use strict';

async function listMatches(db, { view = '', division = '', season = '', limit = 50, offset = 0 }) {
  const params = [];
  const clauses = [];
  let orderBy = 'ORDER BY m.scheduled_at DESC, m.id DESC';

  if (view === 'schedule') {
    clauses.push("m.status IN ('scheduled', 'live')");
    orderBy = 'ORDER BY m.scheduled_at ASC, m.id ASC';
  } else if (view === 'results') {
    clauses.push("m.status = 'finished'");
    orderBy = 'ORDER BY m.scheduled_at DESC, m.id DESC';
  }

  if (division === 'women' || division === 'men') {
    params.push(division);
    clauses.push(`tr.division = $${params.length}`);
  }
  if (season && season !== 'all') {
    params.push(season);
    clauses.push(`tr.season = $${params.length}`);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const countRes = await db.query(
    `SELECT COUNT(*)::int AS total FROM matches m JOIN tournaments tr ON tr.id = m.tournament_id ${where}`,
    params
  );

  params.push(limit, offset);
  const { rows } = await db.query(
    `SELECT
       m.id, m.tournament_id, m.scheduled_at, m.venue, m.status,
       m.home_sets, m.away_sets, m.winner_team_id,
       m.home_team_id, ht.name AS home_team_name, ht.slug AS home_team_slug,
       m.away_team_id, at.name AS away_team_name, at.slug AS away_team_slug,
       tr.name AS tournament_name, tr.slug AS tournament_slug, tr.win_sets, tr.division, tr.season
     FROM matches m
     JOIN teams ht ON ht.id = m.home_team_id
     JOIN teams at ON at.id = m.away_team_id
     JOIN tournaments tr ON tr.id = m.tournament_id
     ${where}
     ${orderBy}
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  if (rows.length > 0) {
    const ids = rows.map((r) => r.id);
    const setsRes = await db.query(
      'SELECT match_id, set_number, home_points, away_points FROM match_sets WHERE match_id = ANY($1::bigint[]) ORDER BY match_id ASC, set_number ASC',
      [ids]
    );
    const byMatch = new Map();
    for (const s of setsRes.rows) {
      const key = String(s.match_id);
      if (!byMatch.has(key)) byMatch.set(key, []);
      byMatch.get(key).push(s);
    }
    for (const row of rows) row.sets = byMatch.get(String(row.id)) || [];
  }

  return { items: rows, total: countRes.rows[0].total };
}

async function findMatchById(db, id) {
  const { rows } = await db.query(
    `SELECT
       m.id, m.tournament_id, m.scheduled_at, m.venue, m.status,
       m.home_sets, m.away_sets, m.winner_team_id,
       m.home_team_id, ht.name AS home_team_name, ht.slug AS home_team_slug,
       m.away_team_id, at.name AS away_team_name, at.slug AS away_team_slug,
       tr.name AS tournament_name, tr.slug AS tournament_slug, tr.win_sets, tr.division, tr.season
     FROM matches m
     JOIN teams ht ON ht.id = m.home_team_id
     JOIN teams at ON at.id = m.away_team_id
     JOIN tournaments tr ON tr.id = m.tournament_id
     WHERE m.id = $1`,
    [id]
  );
  return rows[0] || null;
}

async function listMatchSets(db, matchId) {
  const { rows } = await db.query(
    'SELECT id, match_id, set_number, home_points, away_points FROM match_sets WHERE match_id = $1 ORDER BY set_number ASC',
    [matchId]
  );
  return rows;
}

async function createMatch(db, data) {
  const { rows } = await db.query(
    `INSERT INTO matches (tournament_id, home_team_id, away_team_id, scheduled_at, venue, status, home_sets, away_sets, winner_team_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
    [data.tournamentId, data.homeTeamId, data.awayTeamId, data.scheduledAt, data.venue, data.status, data.homeSets, data.awaySets, data.winnerTeamId]
  );
  return rows[0].id;
}

async function updateMatch(db, id, data) {
  await db.query(
    'UPDATE matches SET scheduled_at = $1, venue = $2, status = $3, home_sets = $4, away_sets = $5, winner_team_id = $6, updated_at = NOW() WHERE id = $7',
    [data.scheduledAt, data.venue, data.status, data.homeSets, data.awaySets, data.winnerTeamId, id]
  );
}

async function replaceMatchSets(db, matchId, sets) {
  await db.query('DELETE FROM match_sets WHERE match_id = $1', [matchId]);
  for (const s of sets) {
    await db.query(
      'INSERT INTO match_sets (match_id, set_number, home_points, away_points) VALUES ($1, $2, $3, $4)',
      [matchId, s.setNumber, s.homePoints, s.awayPoints]
    );
  }
}

async function deleteMatch(db, id) {
  const { rowCount } = await db.query('DELETE FROM matches WHERE id = $1', [id]);
  return rowCount > 0;
}

module.exports = {
  listMatches, findMatchById, listMatchSets, createMatch, updateMatch, replaceMatchSets, deleteMatch
};
