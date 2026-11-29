'use strict';

async function getFinishedMatchesWithSets(db) {
  const { rows: matches } = await db.query(
    "SELECT id, home_team_id, away_team_id, home_sets, away_sets, winner_team_id FROM matches WHERE status = 'finished'"
  );
  const { rows: sets } = await db.query(
    "SELECT ms.match_id, ms.home_points, ms.away_points FROM match_sets ms JOIN matches m ON m.id = ms.match_id WHERE m.status = 'finished'"
  );
  return { matches, sets };
}

async function getFinishedPlayerMatchStats(db) {
  const { rows } = await db.query(
    `SELECT pms.player_id, pms.team_id, pms.attacks, pms.attack_errors, pms.blocks, pms.aces, pms.service_errors, m.winner_team_id
     FROM player_match_stats pms
     JOIN matches m ON m.id = pms.match_id
     WHERE m.status = 'finished'`
  );
  return rows;
}

async function replaceTeamRankings(db, rows) {
  await db.query('DELETE FROM team_rankings');
  for (const r of rows) {
    await db.query(
      `INSERT INTO team_rankings (
         team_id, matches_played, wins, losses,
         sets_won, sets_lost, set_difference,
         points_for, points_against, rating_value, recalculated_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())`,
      [r.teamId, r.matchesPlayed, r.wins, r.losses, r.setsWon, r.setsLost, r.setDifference, r.pointsFor, r.pointsAgainst, r.ratingValue]
    );
  }
}

async function replacePlayerRankings(db, rows) {
  await db.query('DELETE FROM player_rankings');
  for (const r of rows) {
    await db.query(
      `INSERT INTO player_rankings (
         player_id, matches_played, wins, losses,
         attacks, attack_errors, blocks, aces, service_errors,
         errors_total, rating_value, recalculated_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())`,
      [r.playerId, r.matchesPlayed, r.wins, r.losses, r.attacks, r.attackErrors, r.blocks, r.aces, r.serviceErrors, r.errorsTotal, r.ratingValue]
    );
  }
}

async function listTeamRankings(db, { division = '', limit = 50, offset = 0 }) {
  const params = [];
  let where = '';
  if (division === 'women' || division === 'men') {
    params.push(division);
    where = 'WHERE t.division = $1';
  }
  const countRes = await db.query(
    `SELECT COUNT(*)::int AS total FROM team_rankings tr JOIN teams t ON t.id = tr.team_id ${where}`,
    params
  );
  params.push(limit, offset);
  const { rows } = await db.query(
    `SELECT
       tr.team_id, t.name AS team_name, t.slug AS team_slug, t.city, t.logo_url, t.division,
       tr.matches_played, tr.wins, tr.losses,
       tr.sets_won, tr.sets_lost, tr.set_difference,
       tr.points_for, tr.points_against,
       tr.rating_value::float8 AS rating_value, tr.recalculated_at
     FROM team_rankings tr
     JOIN teams t ON t.id = tr.team_id
     ${where}
     ORDER BY tr.rating_value DESC NULLS LAST, tr.wins DESC, tr.set_difference DESC, (tr.points_for - tr.points_against) DESC, t.name ASC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return { items: rows, total: countRes.rows[0].total };
}

async function listPlayerRankings(db, { division = '', limit = 50, offset = 0 }) {
  const params = [];
  let where = '';
  if (division === 'women' || division === 'men') {
    params.push(division);
    where = 'WHERE p.division = $1';
  }
  const countRes = await db.query(
    `SELECT COUNT(*)::int AS total FROM player_rankings pr JOIN players p ON p.id = pr.player_id ${where}`,
    params
  );
  params.push(limit, offset);
  const { rows } = await db.query(
    `SELECT
       pr.player_id, p.first_name, p.last_name, p.slug AS player_slug, p.position, p.photo_url, p.division,
       t.name AS current_team_name, t.slug AS current_team_slug,
       pr.matches_played, pr.wins, pr.losses,
       pr.attacks, pr.attack_errors, pr.blocks, pr.aces, pr.service_errors,
       pr.errors_total, pr.rating_value::float8 AS rating_value, pr.recalculated_at
     FROM player_rankings pr
     JOIN players p ON p.id = pr.player_id
     LEFT JOIN team_members tm ON tm.player_id = p.id AND tm.left_on IS NULL
     LEFT JOIN teams t ON t.id = tm.team_id
     ${where}
     ORDER BY pr.rating_value DESC NULLS LAST, pr.wins DESC, pr.attacks DESC, pr.blocks DESC, pr.aces DESC, pr.errors_total ASC, p.last_name ASC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return { items: rows, total: countRes.rows[0].total };
}

module.exports = {
  getFinishedMatchesWithSets, getFinishedPlayerMatchStats,
  replaceTeamRankings, replacePlayerRankings, listTeamRankings, listPlayerRankings
};
