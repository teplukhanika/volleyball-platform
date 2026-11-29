'use strict';

async function listSeasons(db, { division = '' }) {
  const params = [];
  let where = '';
  if (division === 'women' || division === 'men') {
    params.push(division);
    where = 'WHERE division = $1';
  }
  const { rows } = await db.query(
    `SELECT DISTINCT season FROM tournaments ${where} ORDER BY season DESC`,
    params
  );
  return rows.map((r) => r.season);
}

async function listTournaments(db, { status = '', division = '', season = '', limit = 50, offset = 0 }) {
  const params = [];
  const clauses = [];
  if (status) {
    params.push(status);
    clauses.push(`tr.status = $${params.length}`);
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
  const countRes = await db.query(`SELECT COUNT(*)::int AS total FROM tournaments tr ${where}`, params);

  params.push(limit, offset);
  const { rows } = await db.query(
    `SELECT
       tr.id, tr.name, tr.slug, tr.season, tr.start_date, tr.end_date,
       tr.status, tr.location, tr.win_sets, tr.division,
       tr.champion_team_name, tr.runner_up_team_name, tr.third_place_team_name,
       tr.mvp_name, tr.notes,
       (SELECT COUNT(*)::int FROM tournament_teams tt WHERE tt.tournament_id = tr.id) AS teams_count,
       (SELECT COUNT(*)::int FROM matches m WHERE m.tournament_id = tr.id) AS matches_count
     FROM tournaments tr
     ${where}
     ORDER BY tr.season DESC, tr.start_date DESC, tr.id DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return { items: rows, total: countRes.rows[0].total };
}

async function findTournamentBySlug(db, slug) {
  const { rows } = await db.query(
    `SELECT id, name, slug, season, start_date, end_date, status, location, win_sets, division,
            champion_team_name, runner_up_team_name, third_place_team_name, mvp_name, notes
     FROM tournaments WHERE slug = $1`,
    [slug]
  );
  return rows[0] || null;
}

async function findTournamentById(db, id) {
  const { rows } = await db.query(
    `SELECT id, name, slug, season, start_date, end_date, status, location, win_sets, division,
            champion_team_name, runner_up_team_name, third_place_team_name, mvp_name, notes
     FROM tournaments WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

async function slugExists(db, slug) {
  const { rowCount } = await db.query('SELECT 1 FROM tournaments WHERE slug = $1', [slug]);
  return rowCount > 0;
}

async function listTournamentTeams(db, tournamentId) {
  const { rows } = await db.query(
    `SELECT tt.tournament_id, tt.team_id, tt.seed, tt.registered_at,
            t.name AS team_name, t.slug AS team_slug, t.city, t.logo_url
     FROM tournament_teams tt
     JOIN teams t ON t.id = tt.team_id
     WHERE tt.tournament_id = $1
     ORDER BY tt.seed ASC NULLS LAST, t.name ASC`,
    [tournamentId]
  );
  return rows;
}

async function isTeamInTournament(db, tournamentId, teamId) {
  const { rowCount } = await db.query(
    'SELECT 1 FROM tournament_teams WHERE tournament_id = $1 AND team_id = $2',
    [tournamentId, teamId]
  );
  return rowCount > 0;
}

async function listTournamentMatches(db, tournamentId) {
  const { rows } = await db.query(
    `SELECT
       m.id, m.scheduled_at, m.venue, m.status, m.home_sets, m.away_sets, m.winner_team_id,
       m.home_team_id, ht.name AS home_team_name, ht.slug AS home_team_slug,
       m.away_team_id, at.name AS away_team_name, at.slug AS away_team_slug
     FROM matches m
     JOIN teams ht ON ht.id = m.home_team_id
     JOIN teams at ON at.id = m.away_team_id
     WHERE m.tournament_id = $1
     ORDER BY m.scheduled_at ASC, m.id ASC`,
    [tournamentId]
  );
  return rows;
}

async function createTournament(db, data) {
  const { rows } = await db.query(
    `INSERT INTO tournaments (name, slug, season, start_date, end_date, status, location, win_sets, division)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id, name, slug, season, start_date, end_date, status, location, win_sets, division`,
    [data.name, data.slug, data.season, data.startDate, data.endDate, data.status, data.location, data.winSets, data.division || 'women']
  );
  return rows[0];
}

async function updateTournament(db, id, data) {
  const { rows } = await db.query(
    `UPDATE tournaments
     SET name = $1, season = $2, start_date = $3, end_date = $4,
         status = $5, location = $6, win_sets = $7, division = $8, updated_at = NOW()
     WHERE id = $9
     RETURNING id, name, slug, season, start_date, end_date, status, location, win_sets, division`,
    [data.name, data.season, data.startDate, data.endDate, data.status, data.location, data.winSets, data.division || 'women', id]
  );
  return rows[0] || null;
}

async function registerTeam(db, { tournamentId, teamId, seed }) {
  const { rows } = await db.query(
    'INSERT INTO tournament_teams (tournament_id, team_id, seed) VALUES ($1, $2, $3) RETURNING tournament_id, team_id, seed, registered_at',
    [tournamentId, teamId, seed]
  );
  return rows[0];
}

async function unregisterTeam(db, { tournamentId, teamId }) {
  const { rowCount } = await db.query(
    'DELETE FROM tournament_teams WHERE tournament_id = $1 AND team_id = $2',
    [tournamentId, teamId]
  );
  return rowCount > 0;
}

async function countTeamMatchesInTournament(db, tournamentId, teamId) {
  const { rows } = await db.query(
    'SELECT COUNT(*)::int AS cnt FROM matches WHERE tournament_id = $1 AND (home_team_id = $2 OR away_team_id = $2)',
    [tournamentId, teamId]
  );
  return rows[0].cnt;
}

module.exports = {
  listSeasons, listTournaments, findTournamentBySlug, findTournamentById, slugExists,
  listTournamentTeams, isTeamInTournament, listTournamentMatches,
  createTournament, updateTournament, registerTeam, unregisterTeam, countTeamMatchesInTournament
};
