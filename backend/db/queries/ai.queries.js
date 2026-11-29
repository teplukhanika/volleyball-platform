'use strict';

async function getCachedInsight(db, { entityType, entityId, lang }) {
  const { rows } = await db.query(
    `SELECT id, entity_type, entity_id, lang, model_name, content, created_at
     FROM ai_insights_cache
     WHERE entity_type = $1 AND entity_id = $2 AND lang = $3`,
    [entityType, entityId, lang]
  );
  return rows[0] || null;
}

async function saveCachedInsight(db, { entityType, entityId, lang, modelName, content }) {
  const { rows } = await db.query(
    `INSERT INTO ai_insights_cache (entity_type, entity_id, lang, model_name, content, created_at)
     VALUES ($1, $2, $3, $4, $5, NOW())
     ON CONFLICT (entity_type, entity_id, lang) DO UPDATE SET
       model_name = EXCLUDED.model_name,
       content = EXCLUDED.content,
       created_at = NOW()
     RETURNING id, entity_type, entity_id, lang, model_name, content, created_at`,
    [entityType, entityId, lang, modelName, content]
  );
  return rows[0];
}

async function getTeamRankingById(db, teamId) {
  const { rows } = await db.query(
    `SELECT tr.*, t.name AS team_name
     FROM team_rankings tr
     JOIN teams t ON t.id = tr.team_id
     WHERE tr.team_id = $1`,
    [teamId]
  );
  return rows[0] || null;
}

async function getRagSnapshot(db, { division = 'women', season = '2026/2027' }) {
  const cleanDiv = division === 'men' ? 'men' : 'women';
  const [tournaments, teamRankings, playerRankings, upcoming, recent] = await Promise.all([
    db.query(
      `SELECT season, name, status, champion_team_name, runner_up_team_name, third_place_team_name, mvp_name, notes
       FROM tournaments
       WHERE division = $1
       ORDER BY season DESC
       LIMIT 12`,
      [cleanDiv]
    ),
    db.query(
      `SELECT t.name, t.city, tr.matches_played, tr.wins, tr.losses, tr.sets_won, tr.sets_lost,
              tr.set_difference, tr.points_for, tr.points_against, tr.rating_value::float8 AS rating_value
       FROM team_rankings tr
       JOIN teams t ON t.id = tr.team_id
       WHERE t.division = $1
       ORDER BY tr.rating_value DESC NULLS LAST, tr.wins DESC
       LIMIT 10`,
      [cleanDiv]
    ),
    db.query(
      `SELECT p.first_name, p.last_name, p.position, t.name AS team_name,
              pr.matches_played, pr.wins, pr.losses, pr.attacks, pr.blocks, pr.aces,
              pr.errors_total, pr.rating_value::float8 AS rating_value
       FROM player_rankings pr
       JOIN players p ON p.id = pr.player_id
       LEFT JOIN team_members tm ON tm.player_id = p.id AND tm.left_on IS NULL
       LEFT JOIN teams t ON t.id = tm.team_id
       WHERE p.division = $1
       ORDER BY pr.rating_value DESC NULLS LAST, pr.attacks DESC
       LIMIT 12`,
      [cleanDiv]
    ),
    db.query(
      `SELECT m.id, m.scheduled_at, m.venue, ht.name AS home_team, at.name AS away_team, tr.season
       FROM matches m
       JOIN teams ht ON ht.id = m.home_team_id
       JOIN teams at ON at.id = m.away_team_id
       JOIN tournaments tr ON tr.id = m.tournament_id
       WHERE tr.division = $1 AND m.status IN ('scheduled', 'live')
       ORDER BY m.scheduled_at ASC
       LIMIT 10`,
      [cleanDiv]
    ),
    db.query(
      `SELECT m.id, m.scheduled_at, m.venue, m.home_sets, m.away_sets,
              ht.name AS home_team, at.name AS away_team, tr.season
       FROM matches m
       JOIN teams ht ON ht.id = m.home_team_id
       JOIN teams at ON at.id = m.away_team_id
       JOIN tournaments tr ON tr.id = m.tournament_id
       WHERE tr.division = $1 AND m.status = 'finished'
       ORDER BY m.scheduled_at DESC
       LIMIT 10`,
      [cleanDiv]
    )
  ]);

  return {
    division: cleanDiv,
    selectedSeason: season,
    championships: tournaments.rows,
    teamRankings: teamRankings.rows,
    playerRankings: playerRankings.rows,
    upcomingMatches: upcoming.rows,
    recentResults: recent.rows
  };
}

module.exports = {
  getCachedInsight,
  saveCachedInsight,
  getTeamRankingById,
  getRagSnapshot
};
