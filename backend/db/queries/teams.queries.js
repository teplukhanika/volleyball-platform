'use strict';

async function listTeams(db, { division = '', limit = 50, offset = 0 }) {
  const params = [];
  let where = '';
  if (division === 'women' || division === 'men') {
    params.push(division);
    where = 'WHERE t.division = $1';
  }
  const countRes = await db.query(`SELECT COUNT(*)::int AS total FROM teams t ${where}`, params);
  params.push(limit, offset);
  const { rows } = await db.query(
    `SELECT
       t.id, t.name, t.slug, t.city, t.logo_url, t.founded_year, t.division,
       COUNT(tm.id) FILTER (WHERE tm.left_on IS NULL)::int AS active_members_count
     FROM teams t
     LEFT JOIN team_members tm ON tm.team_id = t.id
     ${where}
     GROUP BY t.id
     ORDER BY t.name ASC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return { items: rows, total: countRes.rows[0].total };
}

async function findTeamBySlug(db, slug) {
  const { rows } = await db.query(
    'SELECT id, name, slug, city, logo_url, founded_year, division FROM teams WHERE slug = $1',
    [slug]
  );
  return rows[0] || null;
}

async function findTeamById(db, id) {
  const { rows } = await db.query(
    'SELECT id, name, slug, city, logo_url, founded_year, division FROM teams WHERE id = $1',
    [id]
  );
  return rows[0] || null;
}

async function slugExists(db, slug) {
  const { rowCount } = await db.query('SELECT 1 FROM teams WHERE slug = $1', [slug]);
  return rowCount > 0;
}

async function listTeamMembers(db, teamId, activeOnly = true) {
  const filter = activeOnly ? 'AND tm.left_on IS NULL' : '';
  const { rows } = await db.query(
    `SELECT
       tm.id AS membership_id, tm.player_id, tm.role, tm.jersey_number, tm.joined_on, tm.left_on,
       p.first_name, p.last_name, p.slug AS player_slug, p.position, p.photo_url
     FROM team_members tm
     JOIN players p ON p.id = tm.player_id
     WHERE tm.team_id = $1 ${filter}
     ORDER BY tm.left_on IS NOT NULL ASC, tm.jersey_number ASC NULLS LAST, p.last_name ASC`,
    [teamId]
  );
  return rows;
}

async function listTeamTournaments(db, teamId) {
  const { rows } = await db.query(
    `SELECT tr.id, tr.name, tr.slug, tr.season, tr.start_date, tr.end_date, tr.status, tr.location, tt.seed
     FROM tournament_teams tt
     JOIN tournaments tr ON tr.id = tt.tournament_id
     WHERE tt.team_id = $1
     ORDER BY tr.start_date DESC`,
    [teamId]
  );
  return rows;
}

async function listTeamMatches(db, teamId, limit = 20) {
  const { rows } = await db.query(
    `SELECT
       m.id, m.scheduled_at, m.venue, m.status, m.home_sets, m.away_sets, m.winner_team_id,
       m.home_team_id, ht.name AS home_team_name, ht.slug AS home_team_slug,
       m.away_team_id, at.name AS away_team_name, at.slug AS away_team_slug,
       tr.name AS tournament_name, tr.slug AS tournament_slug
     FROM matches m
     JOIN teams ht ON ht.id = m.home_team_id
     JOIN teams at ON at.id = m.away_team_id
     JOIN tournaments tr ON tr.id = m.tournament_id
     WHERE m.home_team_id = $1 OR m.away_team_id = $1
     ORDER BY m.scheduled_at DESC
     LIMIT $2`,
    [teamId, limit]
  );
  return rows;
}

async function createTeam(db, data) {
  const { rows } = await db.query(
    `INSERT INTO teams (name, slug, city, logo_url, founded_year, division)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, name, slug, city, logo_url, founded_year, division`,
    [data.name, data.slug, data.city, data.logoUrl, data.foundedYear, data.division || 'women']
  );
  return rows[0];
}

async function updateTeam(db, id, data) {
  const { rows } = await db.query(
    `UPDATE teams
     SET name = $1, city = $2, logo_url = $3, founded_year = $4, division = $5, updated_at = NOW()
     WHERE id = $6
     RETURNING id, name, slug, city, logo_url, founded_year, division`,
    [data.name, data.city, data.logoUrl, data.foundedYear, data.division || 'women', id]
  );
  return rows[0] || null;
}

async function addTeamMember(db, { teamId, playerId, role, jerseyNumber, joinedOn }) {
  const { rows } = await db.query(
    `INSERT INTO team_members (team_id, player_id, role, jersey_number, joined_on)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, team_id, player_id, role, jersey_number, joined_on, left_on`,
    [teamId, playerId, role, jerseyNumber, joinedOn]
  );
  return rows[0];
}

async function closeTeamMember(db, { teamId, membershipId, leftOn }) {
  const { rows } = await db.query(
    `UPDATE team_members SET left_on = $1 WHERE id = $2 AND team_id = $3
     RETURNING id, team_id, player_id, role, jersey_number, joined_on, left_on`,
    [leftOn, membershipId, teamId]
  );
  return rows[0] || null;
}

module.exports = {
  listTeams, findTeamBySlug, findTeamById, slugExists,
  listTeamMembers, listTeamTournaments, listTeamMatches,
  createTeam, updateTeam, addTeamMember, closeTeamMember
};
