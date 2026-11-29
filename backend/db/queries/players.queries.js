'use strict';

async function listPlayers(db, { search = '', division = '', limit = 50, offset = 0 }) {
  const params = [];
  const clauses = [];

  if (division === 'women' || division === 'men') {
    params.push(division);
    clauses.push(`p.division = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    clauses.push(`(p.first_name ILIKE $${params.length} OR p.last_name ILIKE $${params.length} OR (p.first_name || ' ' || p.last_name) ILIKE $${params.length})`);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const countRes = await db.query(`SELECT COUNT(*)::int AS total FROM players p ${where}`, params);

  params.push(limit, offset);
  const limitIdx = params.length - 1;
  const offsetIdx = params.length;

  const { rows } = await db.query(
    `SELECT
       p.id, p.first_name, p.last_name, p.slug, p.birth_date,
       p.position, p.height_cm, p.photo_url, p.bio, p.division,
       t.id AS current_team_id, t.name AS current_team_name, t.slug AS current_team_slug,
       tm.jersey_number, tm.role AS team_role
     FROM players p
     LEFT JOIN team_members tm ON tm.player_id = p.id AND tm.left_on IS NULL
     LEFT JOIN teams t ON t.id = tm.team_id
     ${where}
     ORDER BY p.last_name ASC, p.first_name ASC
     LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    params
  );
  return { items: rows, total: countRes.rows[0].total };
}

async function findPlayerBySlug(db, slug) {
  const { rows } = await db.query(
    `SELECT
       p.id, p.first_name, p.last_name, p.slug, p.birth_date,
       p.position, p.height_cm, p.photo_url, p.bio, p.division,
       t.id AS current_team_id, t.name AS current_team_name, t.slug AS current_team_slug,
       tm.jersey_number, tm.role AS team_role, tm.joined_on
     FROM players p
     LEFT JOIN team_members tm ON tm.player_id = p.id AND tm.left_on IS NULL
     LEFT JOIN teams t ON t.id = tm.team_id
     WHERE p.slug = $1`,
    [slug]
  );
  return rows[0] || null;
}

async function findPlayerById(db, id) {
  const { rows } = await db.query(
    `SELECT id, first_name, last_name, slug, birth_date, position, height_cm, photo_url, bio, division
     FROM players WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

async function slugExists(db, slug) {
  const { rowCount } = await db.query('SELECT 1 FROM players WHERE slug = $1', [slug]);
  return rowCount > 0;
}

async function listPlayerHistory(db, playerId) {
  const { rows } = await db.query(
    `SELECT
       tm.id, tm.team_id, t.name AS team_name, t.slug AS team_slug,
       tm.role, tm.jersey_number, tm.joined_on, tm.left_on
     FROM team_members tm
     JOIN teams t ON t.id = tm.team_id
     WHERE tm.player_id = $1
     ORDER BY tm.joined_on DESC, tm.id DESC`,
    [playerId]
  );
  return rows;
}

async function listPlayerRecentMatches(db, playerId, limit = 10) {
  const { rows } = await db.query(
    `SELECT
       m.id, m.scheduled_at, m.status, m.home_sets, m.away_sets, m.winner_team_id,
       ht.name AS home_team_name, ht.slug AS home_team_slug,
       at.name AS away_team_name, at.slug AS away_team_slug,
       tr.name AS tournament_name, tr.slug AS tournament_slug,
       pms.team_id AS player_team_id,
       pms.attacks, pms.attack_errors, pms.blocks, pms.aces, pms.service_errors
     FROM player_match_stats pms
     JOIN matches m ON m.id = pms.match_id
     JOIN teams ht ON ht.id = m.home_team_id
     JOIN teams at ON at.id = m.away_team_id
     JOIN tournaments tr ON tr.id = m.tournament_id
     WHERE pms.player_id = $1
     ORDER BY m.scheduled_at DESC
     LIMIT $2`,
    [playerId, limit]
  );
  return rows;
}

async function createPlayer(db, data) {
  const { rows } = await db.query(
    `INSERT INTO players (first_name, last_name, slug, birth_date, position, height_cm, photo_url, bio, division)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id, first_name, last_name, slug, birth_date, position, height_cm, photo_url, bio, division`,
    [
      data.firstName, data.lastName, data.slug, data.birthDate,
      data.position, data.heightCm, data.photoUrl, data.bio, data.division || 'women'
    ]
  );
  return rows[0];
}

async function updatePlayer(db, id, data) {
  const { rows } = await db.query(
    `UPDATE players
     SET first_name = $1, last_name = $2, birth_date = $3, position = $4,
         height_cm = $5, photo_url = $6, bio = $7, division = $8, updated_at = NOW()
     WHERE id = $9
     RETURNING id, first_name, last_name, slug, birth_date, position, height_cm, photo_url, bio, division`,
    [
      data.firstName, data.lastName, data.birthDate, data.position,
      data.heightCm, data.photoUrl, data.bio, data.division || 'women', id
    ]
  );
  return rows[0] || null;
}

module.exports = {
  listPlayers, findPlayerBySlug, findPlayerById, slugExists,
  listPlayerHistory, listPlayerRecentMatches, createPlayer, updatePlayer
};
