'use strict';

async function getMatchPlayerStats(db, matchId) {
  const { rows } = await db.query(
    `SELECT
       pms.id, pms.match_id, pms.player_id, pms.team_id,
       pms.attacks, pms.attack_errors, pms.blocks, pms.aces, pms.service_errors,
       p.first_name, p.last_name, p.slug AS player_slug, p.position,
       t.name AS team_name, t.slug AS team_slug
     FROM player_match_stats pms
     JOIN players p ON p.id = pms.player_id
     JOIN teams t ON t.id = pms.team_id
     WHERE pms.match_id = $1
     ORDER BY t.name ASC, p.last_name ASC, p.first_name ASC`,
    [matchId]
  );
  return rows;
}

async function listEligiblePlayersForTeamOnDate(db, teamId, matchDateIso) {
  const matchDate = String(matchDateIso).slice(0, 10);
  const { rows } = await db.query(
    `SELECT DISTINCT
       p.id AS player_id, p.first_name, p.last_name, p.slug AS player_slug, p.position,
       tm.team_id, tm.jersey_number
     FROM team_members tm
     JOIN players p ON p.id = tm.player_id
     WHERE tm.team_id = $1
       AND tm.joined_on <= $2::date
       AND (tm.left_on IS NULL OR tm.left_on >= $2::date)
     ORDER BY tm.jersey_number ASC NULLS LAST, p.last_name ASC`,
    [teamId, matchDate]
  );
  return rows;
}

async function isPlayerMemberOnDate(db, { playerId, teamId, matchDateIso }) {
  const matchDate = String(matchDateIso).slice(0, 10);
  const { rowCount } = await db.query(
    `SELECT 1
     FROM team_members
     WHERE player_id = $1
       AND team_id = $2
       AND joined_on <= $3::date
       AND (left_on IS NULL OR left_on >= $3::date)
     LIMIT 1`,
    [playerId, teamId, matchDate]
  );
  return rowCount > 0;
}

async function replaceMatchPlayerStats(db, matchId, statsList) {
  await db.query('DELETE FROM player_match_stats WHERE match_id = $1', [matchId]);
  for (const s of statsList) {
    await db.query(
      `INSERT INTO player_match_stats (
         match_id, player_id, team_id,
         attacks, attack_errors, blocks, aces, service_errors
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        matchId,
        s.playerId,
        s.teamId,
        s.attacks,
        s.attackErrors,
        s.blocks,
        s.aces,
        s.serviceErrors
      ]
    );
  }
}

async function getPlayerRankingRow(db, playerId) {
  const { rows } = await db.query(
    `SELECT
       matches_played, wins, losses,
       attacks, attack_errors, blocks, aces, service_errors, errors_total,
       rating_value::float8 AS rating_value, recalculated_at
     FROM player_rankings
     WHERE player_id = $1`,
    [playerId]
  );
  return rows[0] || null;
}

async function listAllPlayerMatchStats(db, playerId) {
  const { rows } = await db.query(
    `SELECT
       m.id AS match_id, m.scheduled_at, m.status, m.home_sets, m.away_sets, m.winner_team_id,
       ht.name AS home_team_name, at.name AS away_team_name,
       tr.name AS tournament_name, tr.slug AS tournament_slug,
       pms.team_id AS player_team_id,
       pms.attacks, pms.attack_errors, pms.blocks, pms.aces, pms.service_errors,
       (pms.attack_errors + pms.service_errors) AS errors_total
     FROM player_match_stats pms
     JOIN matches m ON m.id = pms.match_id
     JOIN teams ht ON ht.id = m.home_team_id
     JOIN teams at ON at.id = m.away_team_id
     JOIN tournaments tr ON tr.id = m.tournament_id
     WHERE pms.player_id = $1
     ORDER BY m.scheduled_at DESC, m.id DESC`,
    [playerId]
  );
  return rows;
}

module.exports = {
  getMatchPlayerStats,
  listEligiblePlayersForTeamOnDate,
  isPlayerMemberOnDate,
  replaceMatchPlayerStats,
  getPlayerRankingRow,
  listAllPlayerMatchStats
};
