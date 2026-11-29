-- Додавання дивізіонів (women / men) та наповнення Чоловічої Суперліги України 2026/2027
-- Джерело даних чоловічої Суперліги: УКВ (https://ukv.org.ua/ukraine/men-superleague/?tab=results&phase=708)

BEGIN;

ALTER TABLE teams
  ADD COLUMN IF NOT EXISTS division VARCHAR(10) NOT NULL DEFAULT 'women'
  CHECK (division IN ('women', 'men'));

ALTER TABLE players
  ADD COLUMN IF NOT EXISTS division VARCHAR(10) NOT NULL DEFAULT 'women'
  CHECK (division IN ('women', 'men'));

ALTER TABLE tournaments
  ADD COLUMN IF NOT EXISTS division VARCHAR(10) NOT NULL DEFAULT 'women'
  CHECK (division IN ('women', 'men'));

CREATE INDEX IF NOT EXISTS idx_teams_division ON teams (division);
CREATE INDEX IF NOT EXISTS idx_players_division ON players (division);
CREATE INDEX IF NOT EXISTS idx_tournaments_division ON tournaments (division);

-- 6 реальних команд Чоловічої Суперліги України (сезон 2026/2027)
INSERT INTO teams (name, slug, city, division)
VALUES
  ('«Локомотив 1945 Харків»', 'lokomotyv-1945-kharkiv', 'Харків', 'men'),
  ('«Епіцентр-Городок»', 'epitsentr-horodok', 'Городок', 'men'),
  ('«Епіцентр-Подоляни»', 'epitsentr-podoliany', 'Городок', 'men'),
  ('ВК «Решетилівка»', 'vk-reshetylivka', 'Решетилівка', 'men'),
  ('«МХП-Ладижин-ШВСМ»', 'mkhp-ladyzhyn-shvsm', 'Вінниця', 'men'),
  ('«Столична-НУБіП»', 'stolychna-nubip', 'Київ', 'men')
ON CONFLICT (name) DO UPDATE SET
  city = EXCLUDED.city,
  division = 'men',
  updated_at = NOW();

-- Турнір Чоловічої Суперліги 2026/2027
INSERT INTO tournaments (name, slug, season, start_date, end_date, status, location, win_sets, division)
VALUES (
  'XXXVI Чемпіонат України — Суперліга (чоловіки)',
  'xxxvi-chempionat-ukrainy-superliha-choloviky-2026-2027',
  '2026/2027',
  '2026-10-15',
  '2027-04-30',
  'ongoing',
  'Україна',
  3,
  'men'
)
ON CONFLICT (slug) DO UPDATE SET
  division = 'men',
  status = 'ongoing',
  updated_at = NOW();

-- Заявки всіх 6 чоловічих команд у турнір
INSERT INTO tournament_teams (tournament_id, team_id, seed)
SELECT tr.id, t.id, ROW_NUMBER() OVER (ORDER BY t.name)
FROM tournaments tr
JOIN teams t ON t.division = 'men'
WHERE tr.slug = 'xxxvi-chempionat-ukrainy-superliha-choloviky-2026-2027'
ON CONFLICT (tournament_id, team_id) DO NOTHING;

-- Реальні завершені матчі 1–2 турів чоловічої Суперліги (жовтень 2026, офіційні партії з УКВ)
DO $$
DECLARE
  v_tr_id BIGINT;
  v_home_id BIGINT;
  v_away_id BIGINT;
  v_match_id BIGINT;
BEGIN
  SELECT id INTO v_tr_id FROM tournaments WHERE slug = 'xxxvi-chempionat-ukrainy-superliha-choloviky-2026-2027';

  -- Матч 1: 16.10.2026 Епіцентр-Подоляни — Епіцентр-Городок 3:0 (30:28, 25:22, 25:21)
  SELECT id INTO v_home_id FROM teams WHERE slug = 'epitsentr-podoliany';
  SELECT id INTO v_away_id FROM teams WHERE slug = 'epitsentr-horodok';
  IF NOT EXISTS (SELECT 1 FROM matches WHERE tournament_id = v_tr_id AND home_team_id = v_home_id AND away_team_id = v_away_id AND scheduled_at = '2026-10-16T14:00:00Z') THEN
    INSERT INTO matches (tournament_id, home_team_id, away_team_id, scheduled_at, venue, status, home_sets, away_sets, winner_team_id)
    VALUES (v_tr_id, v_home_id, v_away_id, '2026-10-16T14:00:00Z', 'Городок, 1-й тур', 'finished', 3, 0, v_home_id)
    RETURNING id INTO v_match_id;
    INSERT INTO match_sets (match_id, set_number, home_points, away_points) VALUES
      (v_match_id, 1, 30, 28), (v_match_id, 2, 25, 22), (v_match_id, 3, 25, 21);
  END IF;

  -- Матч 2: 17.10.2026 Епіцентр-Городок — МХП-Ладижин-ШВСМ 3:1 (25:16, 20:25, 28:26, 25:21)
  SELECT id INTO v_home_id FROM teams WHERE slug = 'epitsentr-horodok';
  SELECT id INTO v_away_id FROM teams WHERE slug = 'mkhp-ladyzhyn-shvsm';
  IF NOT EXISTS (SELECT 1 FROM matches WHERE tournament_id = v_tr_id AND home_team_id = v_home_id AND away_team_id = v_away_id AND scheduled_at = '2026-10-17T15:00:00Z') THEN
    INSERT INTO matches (tournament_id, home_team_id, away_team_id, scheduled_at, venue, status, home_sets, away_sets, winner_team_id)
    VALUES (v_tr_id, v_home_id, v_away_id, '2026-10-17T15:00:00Z', 'Городок, 1-й тур', 'finished', 3, 1, v_home_id)
    RETURNING id INTO v_match_id;
    INSERT INTO match_sets (match_id, set_number, home_points, away_points) VALUES
      (v_match_id, 1, 25, 16), (v_match_id, 2, 20, 25), (v_match_id, 3, 28, 26), (v_match_id, 4, 25, 21);
  END IF;

  -- Матч 3: 18.10.2026 Локомотив 1945 Харків — Столична-НУБіП 3:0 (25:21, 25:19, 25:20)
  SELECT id INTO v_home_id FROM teams WHERE slug = 'lokomotyv-1945-kharkiv';
  SELECT id INTO v_away_id FROM teams WHERE slug = 'stolychna-nubip';
  IF NOT EXISTS (SELECT 1 FROM matches WHERE tournament_id = v_tr_id AND home_team_id = v_home_id AND away_team_id = v_away_id AND scheduled_at = '2026-10-18T09:00:00Z') THEN
    INSERT INTO matches (tournament_id, home_team_id, away_team_id, scheduled_at, venue, status, home_sets, away_sets, winner_team_id)
    VALUES (v_tr_id, v_home_id, v_away_id, '2026-10-18T09:00:00Z', '1-й тур, Суперліга', 'finished', 3, 0, v_home_id)
    RETURNING id INTO v_match_id;
    INSERT INTO match_sets (match_id, set_number, home_points, away_points) VALUES
      (v_match_id, 1, 25, 21), (v_match_id, 2, 25, 19), (v_match_id, 3, 25, 20);
  END IF;

  -- Матч 4: 18.10.2026 МХП-Ладижин-ШВСМ — Епіцентр-Подоляни 0:3 (20:25, 27:29, 22:25)
  SELECT id INTO v_home_id FROM teams WHERE slug = 'mkhp-ladyzhyn-shvsm';
  SELECT id INTO v_away_id FROM teams WHERE slug = 'epitsentr-podoliany';
  IF NOT EXISTS (SELECT 1 FROM matches WHERE tournament_id = v_tr_id AND home_team_id = v_home_id AND away_team_id = v_away_id AND scheduled_at = '2026-10-18T11:00:00Z') THEN
    INSERT INTO matches (tournament_id, home_team_id, away_team_id, scheduled_at, venue, status, home_sets, away_sets, winner_team_id)
    VALUES (v_tr_id, v_home_id, v_away_id, '2026-10-18T11:00:00Z', '1-й тур, Суперліга', 'finished', 0, 3, v_away_id)
    RETURNING id INTO v_match_id;
    INSERT INTO match_sets (match_id, set_number, home_points, away_points) VALUES
      (v_match_id, 1, 20, 25), (v_match_id, 2, 27, 29), (v_match_id, 3, 22, 25);
  END IF;

  -- Матч 5: 23.10.2026 Столична-НУБіП — МХП-Ладижин-ШВСМ 0:3 (13:25, 23:25, 22:25)
  SELECT id INTO v_home_id FROM teams WHERE slug = 'stolychna-nubip';
  SELECT id INTO v_away_id FROM teams WHERE slug = 'mkhp-ladyzhyn-shvsm';
  IF NOT EXISTS (SELECT 1 FROM matches WHERE tournament_id = v_tr_id AND home_team_id = v_home_id AND away_team_id = v_away_id AND scheduled_at = '2026-10-23T14:30:00Z') THEN
    INSERT INTO matches (tournament_id, home_team_id, away_team_id, scheduled_at, venue, status, home_sets, away_sets, winner_team_id)
    VALUES (v_tr_id, v_home_id, v_away_id, '2026-10-23T14:30:00Z', '2-й тур, Суперліга', 'finished', 0, 3, v_away_id)
    RETURNING id INTO v_match_id;
    INSERT INTO match_sets (match_id, set_number, home_points, away_points) VALUES
      (v_match_id, 1, 13, 25), (v_match_id, 2, 23, 25), (v_match_id, 3, 22, 25);
  END IF;

  -- Матч 6: 24.10.2026 ВК Решетилівка — Локомотив 1945 Харків 2:3 (25:21, 22:25, 25:22, 17:25, 10:15)
  SELECT id INTO v_home_id FROM teams WHERE slug = 'vk-reshetylivka';
  SELECT id INTO v_away_id FROM teams WHERE slug = 'lokomotyv-1945-kharkiv';
  IF NOT EXISTS (SELECT 1 FROM matches WHERE tournament_id = v_tr_id AND home_team_id = v_home_id AND away_team_id = v_away_id AND scheduled_at = '2026-10-24T13:00:00Z') THEN
    INSERT INTO matches (tournament_id, home_team_id, away_team_id, scheduled_at, venue, status, home_sets, away_sets, winner_team_id)
    VALUES (v_tr_id, v_home_id, v_away_id, '2026-10-24T13:00:00Z', '2-й тур, Суперліга', 'finished', 2, 3, v_away_id)
    RETURNING id INTO v_match_id;
    INSERT INTO match_sets (match_id, set_number, home_points, away_points) VALUES
      (v_match_id, 1, 25, 21), (v_match_id, 2, 22, 25), (v_match_id, 3, 25, 22), (v_match_id, 4, 17, 25), (v_match_id, 5, 10, 15);
  END IF;

  -- Найближчі заплановані матчі 4-го туру (11–13 грудня 2026, офіційний календар УКВ)
  SELECT id INTO v_home_id FROM teams WHERE slug = 'stolychna-nubip';
  SELECT id INTO v_away_id FROM teams WHERE slug = 'epitsentr-horodok';
  IF NOT EXISTS (SELECT 1 FROM matches WHERE tournament_id = v_tr_id AND home_team_id = v_home_id AND away_team_id = v_away_id AND scheduled_at = '2026-12-11T15:00:00Z') THEN
    INSERT INTO matches (tournament_id, home_team_id, away_team_id, scheduled_at, venue, status)
    VALUES (v_tr_id, v_home_id, v_away_id, '2026-12-11T15:00:00Z', '4-й тур, Суперліга', 'scheduled');
  END IF;

  SELECT id INTO v_home_id FROM teams WHERE slug = 'lokomotyv-1945-kharkiv';
  SELECT id INTO v_away_id FROM teams WHERE slug = 'mkhp-ladyzhyn-shvsm';
  IF NOT EXISTS (SELECT 1 FROM matches WHERE tournament_id = v_tr_id AND home_team_id = v_home_id AND away_team_id = v_away_id AND scheduled_at = '2026-12-11T17:00:00Z') THEN
    INSERT INTO matches (tournament_id, home_team_id, away_team_id, scheduled_at, venue, status)
    VALUES (v_tr_id, v_home_id, v_away_id, '2026-12-11T17:00:00Z', '4-й тур, Суперліга', 'scheduled');
  END IF;

  SELECT id INTO v_home_id FROM teams WHERE slug = 'epitsentr-horodok';
  SELECT id INTO v_away_id FROM teams WHERE slug = 'vk-reshetylivka';
  IF NOT EXISTS (SELECT 1 FROM matches WHERE tournament_id = v_tr_id AND home_team_id = v_home_id AND away_team_id = v_away_id AND scheduled_at = '2026-12-12T15:00:00Z') THEN
    INSERT INTO matches (tournament_id, home_team_id, away_team_id, scheduled_at, venue, status)
    VALUES (v_tr_id, v_home_id, v_away_id, '2026-12-12T15:00:00Z', '4-й тур, Суперліга', 'scheduled');
  END IF;

  SELECT id INTO v_home_id FROM teams WHERE slug = 'vk-reshetylivka';
  SELECT id INTO v_away_id FROM teams WHERE slug = 'stolychna-nubip';
  IF NOT EXISTS (SELECT 1 FROM matches WHERE tournament_id = v_tr_id AND home_team_id = v_home_id AND away_team_id = v_away_id AND scheduled_at = '2026-12-13T12:00:00Z') THEN
    INSERT INTO matches (tournament_id, home_team_id, away_team_id, scheduled_at, venue, status)
    VALUES (v_tr_id, v_home_id, v_away_id, '2026-12-13T12:00:00Z', '4-й тур, Суперліга', 'scheduled');
  END IF;
END $$;

COMMIT;
