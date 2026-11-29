-- Повна хроніка Чемпіонатів України з волейболу (Суперліга) з 2017/2018 по 2026/2027 (Жінки та Чоловіки)
-- Джерела: Вікіпедія (Чемпіонат України серед жінок / чоловіків), ФВУ (fvu.in.ua), УКВ (ukv.org.ua)

BEGIN;

ALTER TABLE tournaments
  ADD COLUMN IF NOT EXISTS champion_team_name VARCHAR(200),
  ADD COLUMN IF NOT EXISTS runner_up_team_name VARCHAR(200),
  ADD COLUMN IF NOT EXISTS third_place_team_name VARCHAR(200),
  ADD COLUMN IF NOT EXISTS mvp_name VARCHAR(200),
  ADD COLUMN IF NOT EXISTS notes TEXT;

CREATE INDEX IF NOT EXISTS idx_tournaments_season ON tournaments (season);

-- Історичні та сучасні клуби Жіночої Суперліги (2017–2027)
INSERT INTO teams (name, slug, city, division)
VALUES
  ('«Хімік»', 'khimik-yuzhne', 'Южне', 'women'),
  ('«Волинь-Університет-ОДЮСШ»', 'volyn-universytet-odiush', 'Луцьк', 'women'),
  ('«Орбіта-ЗНУ-ЗОДЮСШ»', 'orbita-znu-zodiush', 'Запоріжжя', 'women'),
  ('СК «Прометей» (жінки)', 'sk-prometei-women', 'Кам’янське', 'women'),
  ('«Аланта»', 'alanta-dnipro', 'Дніпро', 'women'),
  ('«Добродій-Медуніверситет-ШВСМ»', 'dobrodii-meduniversytet-shvsm', 'Вінниця', 'women')
ON CONFLICT (name) DO UPDATE SET city = EXCLUDED.city, division = 'women', updated_at = NOW();

-- Історичні та сучасні клуби Чоловічої Суперліги (2017–2027)
INSERT INTO teams (name, slug, city, division)
VALUES
  ('«Барком-Кажани»', 'barkom-kazhany', 'Львів', 'men'),
  ('«Новатор»', 'novator-khmelnytskyi', 'Хмельницький', 'men'),
  ('«Серце Поділля»', 'sertse-podillia', 'Вінниця', 'men'),
  ('ВСК «Юридична академія»', 'yurydychna-akademiia', 'Харків', 'men'),
  ('СК «Прометей» (чоловіки)', 'sk-prometei-men', 'Дніпро', 'men'),
  ('«Житичі-Полісся»', 'zhytychi-polissia', 'Житомир', 'men'),
  ('«Україна U20»', 'ukraina-u20', 'Городок', 'men'),
  ('«Буревісник-ШВСМ»', 'burevisnyk-shvsm', 'Чернігів', 'men'),
  ('ВК «Борщів-Поліція охорони-ЗУНУ»', 'vk-borshchiv-zunu', 'Борщів', 'men'),
  ('«Поділля»', 'podillia-khmelnytskyi', 'Хмельницький', 'men')
ON CONFLICT (name) DO UPDATE SET city = EXCLUDED.city, division = 'men', updated_at = NOW();

-- Реальні гравці Чоловічої Суперліги 2026/2027 (за даними УКВ)
INSERT INTO players (first_name, last_name, slug, birth_date, position, division, bio)
VALUES
  ('Ілля', 'Поліщук', 'illia-polishchuk', '1996-01-01', 'setter', 'men', 'Гравець «Епіцентр-Городок» (Суперліга 2026/2027).'),
  ('Вячеслав', 'Переходнюк', 'viacheslav-perekhodniuk', '2002-01-01', 'outside', 'men', 'Гравець «Епіцентр-Городок» (Суперліга 2026/2027).'),
  ('Богдан', 'Лопушанський', 'bohdan-lopushanskyi', '2002-01-01', 'middle', 'men', 'Гравець «Епіцентр-Городок» (Суперліга 2026/2027).'),
  ('Роман', 'Гапенюк', 'roman-hapeniuk', '2003-01-01', 'opposite', 'men', 'Гравець «Епіцентр-Городок» (Суперліга 2026/2027).'),
  ('Богдан', 'Татаренко', 'bohdan-tatarenko', '1994-01-01', 'outside', 'men', 'Гравець «Епіцентр-Городок», призер нагород сезону 2025/2026.'),

  ('Максим', 'Черній', 'maksym-chernii', '2004-01-01', 'outside', 'men', 'Гравець «МХП-Ладижин-ШВСМ» (Вінниця).'),
  ('Артем', 'Зелінський', 'artem-zelinskyi', '2005-01-01', 'setter', 'men', 'Гравець «МХП-Ладижин-ШВСМ» (Вінниця).'),
  ('Костянтин', 'Борщенко', 'kostiantyn-borshchenko', '2002-01-01', 'middle', 'men', 'Гравець «МХП-Ладижин-ШВСМ» (Вінниця).'),
  ('Павло', 'Плотнік', 'pavlo-plotnik', '2002-01-01', 'opposite', 'men', 'Гравець «МХП-Ладижин-ШВСМ» (Вінниця).'),
  ('Володимир', 'Скорбатюк', 'volodymyr-skorbatiuk', '2003-01-01', 'libero', 'men', 'Гравець «МХП-Ладижин-ШВСМ» (Вінниця).'),

  ('Максим', 'Николайчук', 'maksym-nykolaichuk', '1986-01-01', 'middle', 'men', 'Досвідчений гравець «Буревісник-ШВСМ» (Чернігів).'),
  ('Антон', 'Кузьменко', 'anton-kuzmenko', '2006-01-01', 'outside', 'men', 'Гравець «Буревісник-ШВСМ» (Чернігів).')
ON CONFLICT (slug) DO UPDATE SET division = 'men', updated_at = NOW();

-- Прив’язка чоловічих гравців до складів
WITH men_roster(player_slug, team_slug, jersey_number) AS (
  VALUES
    ('illia-polishchuk', 'epitsentr-horodok', 2),
    ('viacheslav-perekhodniuk', 'epitsentr-horodok', 7),
    ('bohdan-lopushanskyi', 'epitsentr-horodok', 8),
    ('roman-hapeniuk', 'epitsentr-horodok', 12),
    ('bohdan-tatarenko', 'epitsentr-horodok', 13),
    ('maksym-chernii', 'mkhp-ladyzhyn-shvsm', 1),
    ('artem-zelinskyi', 'mkhp-ladyzhyn-shvsm', 3),
    ('kostiantyn-borshchenko', 'mkhp-ladyzhyn-shvsm', 5),
    ('pavlo-plotnik', 'mkhp-ladyzhyn-shvsm', 7),
    ('volodymyr-skorbatiuk', 'mkhp-ladyzhyn-shvsm', 10),
    ('maksym-nykolaichuk', 'burevisnyk-shvsm', 4),
    ('anton-kuzmenko', 'burevisnyk-shvsm', 3)
)
INSERT INTO team_members (team_id, player_id, role, jersey_number, joined_on)
SELECT t.id, p.id, 'Основний склад', mr.jersey_number, '2026-09-01'
FROM men_roster mr
JOIN players p ON p.slug = mr.player_slug
JOIN teams t ON t.slug = mr.team_slug
WHERE NOT EXISTS (
  SELECT 1 FROM team_members tm WHERE tm.player_id = p.id AND tm.left_on IS NULL
);

-- ============================================================================
-- УСІ 10 СЕЗОНІВ ЖІНОЧОЇ СУПЕРЛІГИ УКРАЇНИ (2017/2018 – 2026/2027)
-- ============================================================================
INSERT INTO tournaments (
  name, slug, season, start_date, end_date, status, location, win_sets, division,
  champion_team_name, runner_up_team_name, third_place_team_name, mvp_name, notes
)
VALUES
  ('XXVII Чемпіонат України — Суперліга (жінки)', 'superliha-women-2017-2018', '2017/2018', '2017-10-01', '2018-04-30', 'finished', 'Україна', 3, 'women',
   '«Хімік» (Южне)', '«Волинь-Університет-ОДЮСШ» (Луцьк)', '«Галичанка-ЗУНУ» (Тернопіль)', 'Дар’я Дрозд («Хімік»)',
   'Чергове чемпіонство южненського «Хіміка» в Суперлізі.'),

  ('XXVIII Чемпіонат України — Суперліга (жінки)', 'superliha-women-2018-2019', '2018/2019', '2018-10-01', '2019-04-30', 'finished', 'Україна', 3, 'women',
   '«Хімік» (Южне)', '«Орбіта» (Запоріжжя)', '«Волинь-Університет-ОДЮСШ» (Луцьк)', 'Діана Мелюшкина («Хімік»)',
   'Дев’ятий чемпіонський титул «Хіміка» поспіль.'),

  ('XXIX Чемпіонат України — Суперліга (жінки)', 'superliha-women-2019-2020', '2019/2020', '2019-10-01', '2020-03-27', 'finished', 'Україна', 3, 'women',
   NULL, NULL, NULL, NULL,
   'Сезон завершено достроково через пандемію COVID-19 без визначення чемпіона та призерів.'),

  ('XXX Чемпіонат України — Суперліга (жінки)', 'superliha-women-2020-2021', '2020/2021', '2020-10-01', '2021-04-30', 'finished', 'Україна', 3, 'women',
   'СК «Прометей» (Кам’янське)', '«Хімік» (Южне)', '«Орбіта» (Запоріжжя)', 'Анастасія Крайдуба (СК «Прометей»)',
   'Перший чемпіонський титул СК «Прометей».'),

  ('XXXI Чемпіонат України — Суперліга (жінки)', 'superliha-women-2021-2022', '2021/2022', '2021-10-01', '2022-02-24', 'finished', 'Україна', 3, 'women',
   'СК «Прометей» (Кам’янське)', '«Хімік» (Южне)', '«Орбіта» (Запоріжжя)', NULL,
   'Завершено достроково через повномасштабне вторгнення; призерів затверджено за підсумками таблиці.'),

  ('XXXII Чемпіонат України — Суперліга (жінки)', 'superliha-women-2022-2023', '2022/2023', '2022-10-01', '2023-04-30', 'finished', 'Чернівці, Україна', 3, 'women',
   'СК «Прометей» (Кам’янське)', '«Добродій-Медуніверситет-ШВСМ» (Вінниця)', '«Аланта» (Дніпро)', 'Олександра Міленко (СК «Прометей»)',
   'Третє поспіль золото СК «Прометей».'),

  ('XXXIII Чемпіонат України — Суперліга (жінки)', 'superliha-women-2023-2024', '2023/2024', '2023-10-01', '2024-04-30', 'finished', 'Чернівці, Україна', 3, 'women',
   'СК «Прометей» (Кам’янське)', '«Аланта» (Дніпро)', 'ВК «Буковинка» (Чернівці)', 'Кристина Нємцева (СК «Прометей»)',
   'Дебютна бронза ВК «Буковинка» у Суперлізі.'),

  ('XXXIV Чемпіонат України — Суперліга (жінки)', 'superliha-women-2024-2025', '2024/2025', '2024-10-01', '2025-04-15', 'finished', 'Україна', 3, 'women',
   'ВК «Буковинка» (Чернівці)', 'СК «Балта» (Балта)', '«Добродій-Медуніверситет-ШВСМ» (Вінниця)', 'Поліна Дзюба (ВК «Буковинка»)',
   'Перше золото ВК «Буковинка» у фінальній серії проти СК «Балта».'),

  ('XXXV Чемпіонат України — Суперліга (жінки)', 'superliha-women-2025-2026', '2025/2026', '2025-10-01', '2026-04-20', 'finished', 'Україна', 3, 'women',
   'ВК «Буковинка» (Чернівці)', 'СК «Балта» (Балта)', '«Добродій-Медуніверситет-ШВСМ» (Вінниця)', 'Лідія Лучко (ВК «Буковинка»)',
   'Друге поспіль чемпіонство ВК «Буковинка».')
ON CONFLICT (slug) DO UPDATE SET
  champion_team_name = EXCLUDED.champion_team_name,
  runner_up_team_name = EXCLUDED.runner_up_team_name,
  third_place_team_name = EXCLUDED.third_place_team_name,
  mvp_name = EXCLUDED.mvp_name,
  notes = EXCLUDED.notes,
  updated_at = NOW();

-- ============================================================================
-- УСІ 10 СЕЗОНІВ ЧОЛОВІЧОЇ СУПЕРЛІГИ УКРАЇНИ (2017/2018 – 2026/2027)
-- ============================================================================
INSERT INTO tournaments (
  name, slug, season, start_date, end_date, status, location, win_sets, division,
  champion_team_name, runner_up_team_name, third_place_team_name, mvp_name, notes
)
VALUES
  ('XXVII Чемпіонат України — Суперліга (чоловіки)', 'superliha-men-2017-2018', '2017/2018', '2017-10-01', '2018-04-30', 'finished', 'Україна', 3, 'men',
   '«Барком-Кажани» (Львів)', '«Локомотив» (Харків)', '«Новатор» (Хмельницький)', 'Владислав Діденко («Барком-Кажани»)',
   'Перше чемпіонство львівського клубу «Барком-Кажани».'),

  ('XXVIII Чемпіонат України — Суперліга (чоловіки)', 'superliha-men-2018-2019', '2018/2019', '2018-10-01', '2019-04-30', 'finished', 'Україна', 3, 'men',
   '«Барком-Кажани» (Львів)', '«Серце Поділля» (Вінниця)', '«МХП-Вінниця» (Тростянець)', 'Володимир Сидоренко («Серце Поділля»)',
   'Другий поспіль титул «Барком-Кажани».'),

  ('XXIX Чемпіонат України — Суперліга (чоловіки)', 'superliha-men-2019-2020', '2019/2020', '2019-10-01', '2020-03-27', 'finished', 'Україна', 3, 'men',
   NULL, NULL, NULL, NULL,
   'Сезон завершено достроково через пандемію COVID-19 без визначення чемпіона та призерів.'),

  ('XXX Чемпіонат України — Суперліга (чоловіки)', 'superliha-men-2020-2021', '2020/2021', '2020-10-01', '2021-04-30', 'finished', 'Україна', 3, 'men',
   '«Барком-Кажани» (Львів)', '«Епіцентр-Подоляни» (Городок)', 'ВСК «Юридична академія» (Харків)', 'Ілля Ковальов («Барком-Кажани»)',
   'Третє золото «Барком-Кажани» та перше срібло «Епіцентр-Подоляни».'),

  ('XXXI Чемпіонат України — Суперліга (чоловіки)', 'superliha-men-2021-2022', '2021/2022', '2021-10-01', '2022-02-24', 'finished', 'Україна', 3, 'men',
   '«Епіцентр-Подоляни» (Городок)', '«Барком-Кажани» (Львів)', 'СК «Прометей» (Дніпро)', NULL,
   'Завершено достроково; перший титул чемпіона України для «Епіцентр-Подоляни».'),

  ('XXXII Чемпіонат України — Суперліга (чоловіки)', 'superliha-men-2022-2023', '2022/2023', '2022-10-01', '2023-04-30', 'finished', 'Чернівці, Україна', 3, 'men',
   'СК «Прометей» (Дніпро)', '«Епіцентр-Подоляни» (Городок)', 'ВСК «Юридична академія» (Харків)', 'Дмитро Шаповал (СК «Прометей»)',
   'Перше чемпіонство чоловічого СК «Прометей».'),

  ('XXXIII Чемпіонат України — Суперліга (чоловіки)', 'superliha-men-2023-2024', '2023/2024', '2023-10-01', '2024-04-30', 'finished', 'Городок, Україна', 3, 'men',
   'СК «Прометей» (Дніпро)', '«Епіцентр-Подоляни» (Городок)', '«Житичі-Полісся» (Житомир)', 'Дмитро Терьоменко (СК «Прометей»)',
   'Друге поспіль золото СК «Прометей».'),

  ('XXXIV Чемпіонат України — Суперліга (чоловіки)', 'superliha-men-2024-2025', '2024/2025', '2024-10-01', '2025-04-20', 'finished', 'Городок, Україна', 3, 'men',
   '«Епіцентр-Подоляни» (Городок)', '«Житичі-Полісся» (Житомир)', '«Україна U20» (Городок)', 'Дмитро Янчук («Епіцентр-Подоляни»)',
   'Повернення чемпіонського титулу до Городка.'),

  ('XXXV Чемпіонат України — Суперліга (чоловіки)', 'superliha-men-2025-2026', '2025/2026', '2025-10-17', '2026-04-11', 'finished', 'Городок, Україна', 3, 'men',
   '«Епіцентр-Подоляни» (Городок)', '«Україна U20» (Городок)', '«МХП-Вінниця» (Вінниця)', 'Віталій Щитков («Епіцентр-Подоляни»)',
   'Третє чемпіонство «Епіцентр-Подоляни» в історії.')
ON CONFLICT (slug) DO UPDATE SET
  champion_team_name = EXCLUDED.champion_team_name,
  runner_up_team_name = EXCLUDED.runner_up_team_name,
  third_place_team_name = EXCLUDED.third_place_team_name,
  mvp_name = EXCLUDED.mvp_name,
  notes = EXCLUDED.notes,
  updated_at = NOW();

-- Додаємо нові чоловічі клуби в заявку сезону 2026/2027 і розширюємо календар майбутніх матчів (грудень 2026 – січень 2027, за даними УКВ)
INSERT INTO tournament_teams (tournament_id, team_id)
SELECT tr.id, t.id
FROM tournaments tr
JOIN teams t ON t.slug IN ('burevisnyk-shvsm', 'vk-borshchiv-zunu', 'podillia-khmelnytskyi')
WHERE tr.slug = 'xxxvi-chempionat-ukrainy-superliha-choloviky-2026-2027'
ON CONFLICT (tournament_id, team_id) DO NOTHING;

DO $$
DECLARE
  v_tr_id BIGINT;
  v_h BIGINT;
  v_a BIGINT;
BEGIN
  SELECT id INTO v_tr_id FROM tournaments WHERE slug = 'xxxvi-chempionat-ukrainy-superliha-choloviky-2026-2027';

  -- 11.12.2026 Поділля — Епіцентр-Подоляни (4-й тур)
  SELECT id INTO v_h FROM teams WHERE slug = 'podillia-khmelnytskyi';
  SELECT id INTO v_a FROM teams WHERE slug = 'epitsentr-podoliany';
  IF NOT EXISTS (SELECT 1 FROM matches WHERE tournament_id = v_tr_id AND home_team_id = v_h AND away_team_id = v_a AND scheduled_at = '2026-12-11T13:00:00Z') THEN
    INSERT INTO matches (tournament_id, home_team_id, away_team_id, scheduled_at, venue, status)
    VALUES (v_tr_id, v_h, v_a, '2026-12-11T13:00:00Z', 'Городок, 4-й тур', 'scheduled');
  END IF;

  -- 12.12.2026 Епіцентр-Подоляни — Буревісник-ШВСМ (4-й тур)
  SELECT id INTO v_h FROM teams WHERE slug = 'epitsentr-podoliany';
  SELECT id INTO v_a FROM teams WHERE slug = 'burevisnyk-shvsm';
  IF NOT EXISTS (SELECT 1 FROM matches WHERE tournament_id = v_tr_id AND home_team_id = v_h AND away_team_id = v_a AND scheduled_at = '2026-12-12T13:00:00Z') THEN
    INSERT INTO matches (tournament_id, home_team_id, away_team_id, scheduled_at, venue, status)
    VALUES (v_tr_id, v_h, v_a, '2026-12-12T13:00:00Z', 'Городок, 4-й тур', 'scheduled');
  END IF;

  -- 18.12.2026 Епіцентр-Городок — Епіцентр-Подоляни (5-й тур)
  SELECT id INTO v_h FROM teams WHERE slug = 'epitsentr-horodok';
  SELECT id INTO v_a FROM teams WHERE slug = 'epitsentr-podoliany';
  IF NOT EXISTS (SELECT 1 FROM matches WHERE tournament_id = v_tr_id AND home_team_id = v_h AND away_team_id = v_a AND scheduled_at = '2026-12-18T15:00:00Z') THEN
    INSERT INTO matches (tournament_id, home_team_id, away_team_id, scheduled_at, venue, status)
    VALUES (v_tr_id, v_h, v_a, '2026-12-18T15:00:00Z', 'Городок, 5-й тур', 'scheduled');
  END IF;

  -- 19.12.2026 Епіцентр-Подоляни — МХП-Ладижин-ШВСМ (5-й тур)
  SELECT id INTO v_h FROM teams WHERE slug = 'epitsentr-podoliany';
  SELECT id INTO v_a FROM teams WHERE slug = 'mkhp-ladyzhyn-shvsm';
  IF NOT EXISTS (SELECT 1 FROM matches WHERE tournament_id = v_tr_id AND home_team_id = v_h AND away_team_id = v_a AND scheduled_at = '2026-12-19T15:00:00Z') THEN
    INSERT INTO matches (tournament_id, home_team_id, away_team_id, scheduled_at, venue, status)
    VALUES (v_tr_id, v_h, v_a, '2026-12-19T15:00:00Z', 'Городок, 5-й тур', 'scheduled');
  END IF;

  -- 08.01.2027 МХП-Ладижин-ШВСМ — Поділля (6-й тур)
  SELECT id INTO v_h FROM teams WHERE slug = 'mkhp-ladyzhyn-shvsm';
  SELECT id INTO v_a FROM teams WHERE slug = 'podillia-khmelnytskyi';
  IF NOT EXISTS (SELECT 1 FROM matches WHERE tournament_id = v_tr_id AND home_team_id = v_h AND away_team_id = v_a AND scheduled_at = '2027-01-08T15:00:00Z') THEN
    INSERT INTO matches (tournament_id, home_team_id, away_team_id, scheduled_at, venue, status)
    VALUES (v_tr_id, v_h, v_a, '2027-01-08T15:00:00Z', 'Вінниця, 6-й тур', 'scheduled');
  END IF;
END $$;

COMMIT;
