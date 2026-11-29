-- Волейбольна платформа: базова схема (11 таблиць)
-- Порожня база без демонстраційних рядків.

BEGIN;

-- 1. Адміністратори (окремо від ігрових таблиць)
CREATE TABLE IF NOT EXISTS admins (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name VARCHAR(150) NOT NULL,
  session_token_hash CHAR(64),
  session_expires_at TIMESTAMPTZ,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Гравці
CREATE TABLE IF NOT EXISTS players (
  id BIGSERIAL PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  slug VARCHAR(180) NOT NULL UNIQUE,
  birth_date DATE,
  position VARCHAR(20) CHECK (position IN ('outside', 'opposite', 'setter', 'middle', 'libero')),
  height_cm SMALLINT CHECK (height_cm IS NULL OR (height_cm BETWEEN 120 AND 250)),
  photo_url TEXT,
  bio TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Команди
CREATE TABLE IF NOT EXISTS teams (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  slug VARCHAR(180) NOT NULL UNIQUE,
  city VARCHAR(120),
  logo_url TEXT,
  founded_year SMALLINT CHECK (founded_year IS NULL OR (founded_year BETWEEN 1895 AND 2100)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Склад команд (періоди участі гравців у командах)
CREATE TABLE IF NOT EXISTS team_members (
  id BIGSERIAL PRIMARY KEY,
  team_id BIGINT NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
  player_id BIGINT NOT NULL REFERENCES players(id) ON DELETE RESTRICT,
  role VARCHAR(60),
  jersey_number SMALLINT CHECK (jersey_number IS NULL OR (jersey_number BETWEEN 0 AND 99)),
  joined_on DATE NOT NULL,
  left_on DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (left_on IS NULL OR left_on >= joined_on)
);

-- Один активний (відкритий) склад на гравця одночасно
CREATE UNIQUE INDEX IF NOT EXISTS idx_team_members_active_player
  ON team_members (player_id)
  WHERE left_on IS NULL;

-- 5. Турніри
CREATE TABLE IF NOT EXISTS tournaments (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NOT NULL UNIQUE,
  season VARCHAR(40) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'scheduled', 'ongoing', 'finished')),
  location VARCHAR(200),
  win_sets SMALLINT NOT NULL DEFAULT 3 CHECK (win_sets BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_date IS NULL OR end_date >= start_date)
);

-- 6. Заявки команд на турнір
CREATE TABLE IF NOT EXISTS tournament_teams (
  tournament_id BIGINT NOT NULL REFERENCES tournaments(id) ON DELETE RESTRICT,
  team_id BIGINT NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
  seed SMALLINT CHECK (seed IS NULL OR seed > 0),
  registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tournament_id, team_id)
);

-- 7. Матчі
CREATE TABLE IF NOT EXISTS matches (
  id BIGSERIAL PRIMARY KEY,
  tournament_id BIGINT NOT NULL REFERENCES tournaments(id) ON DELETE RESTRICT,
  home_team_id BIGINT NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
  away_team_id BIGINT NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
  scheduled_at TIMESTAMPTZ NOT NULL,
  venue VARCHAR(200),
  status VARCHAR(20) NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'live', 'finished', 'cancelled')),
  home_sets SMALLINT NOT NULL DEFAULT 0 CHECK (home_sets >= 0),
  away_sets SMALLINT NOT NULL DEFAULT 0 CHECK (away_sets >= 0),
  winner_team_id BIGINT REFERENCES teams(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (home_team_id <> away_team_id),
  CHECK (
    winner_team_id IS NULL
    OR winner_team_id = home_team_id
    OR winner_team_id = away_team_id
  )
);

-- 8. Партії матчу
CREATE TABLE IF NOT EXISTS match_sets (
  id BIGSERIAL PRIMARY KEY,
  match_id BIGINT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  set_number SMALLINT NOT NULL CHECK (set_number BETWEEN 1 AND 5),
  home_points SMALLINT NOT NULL CHECK (home_points >= 0),
  away_points SMALLINT NOT NULL CHECK (away_points >= 0),
  UNIQUE (match_id, set_number),
  CHECK (home_points <> away_points)
);

-- 9. Статистика гравців у матчі
CREATE TABLE IF NOT EXISTS player_match_stats (
  id BIGSERIAL PRIMARY KEY,
  match_id BIGINT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  player_id BIGINT NOT NULL REFERENCES players(id) ON DELETE RESTRICT,
  team_id BIGINT NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
  attacks INTEGER NOT NULL DEFAULT 0 CHECK (attacks >= 0),
  attack_errors INTEGER NOT NULL DEFAULT 0 CHECK (attack_errors >= 0),
  blocks INTEGER NOT NULL DEFAULT 0 CHECK (blocks >= 0),
  aces INTEGER NOT NULL DEFAULT 0 CHECK (aces >= 0),
  service_errors INTEGER NOT NULL DEFAULT 0 CHECK (service_errors >= 0),
  UNIQUE (match_id, player_id)
);

-- 10. Кеш індивідуального рейтингу (перезбирається сервером)
CREATE TABLE IF NOT EXISTS player_rankings (
  player_id BIGINT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  matches_played INTEGER NOT NULL DEFAULT 0 CHECK (matches_played >= 0),
  wins INTEGER NOT NULL DEFAULT 0 CHECK (wins >= 0),
  losses INTEGER NOT NULL DEFAULT 0 CHECK (losses >= 0),
  attacks INTEGER NOT NULL DEFAULT 0 CHECK (attacks >= 0),
  attack_errors INTEGER NOT NULL DEFAULT 0 CHECK (attack_errors >= 0),
  blocks INTEGER NOT NULL DEFAULT 0 CHECK (blocks >= 0),
  aces INTEGER NOT NULL DEFAULT 0 CHECK (aces >= 0),
  service_errors INTEGER NOT NULL DEFAULT 0 CHECK (service_errors >= 0),
  errors_total INTEGER NOT NULL DEFAULT 0 CHECK (errors_total >= 0),
  rating_value NUMERIC(10, 2),
  recalculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Кеш командного рейтингу (перезбирається сервером)
CREATE TABLE IF NOT EXISTS team_rankings (
  team_id BIGINT PRIMARY KEY REFERENCES teams(id) ON DELETE CASCADE,
  matches_played INTEGER NOT NULL DEFAULT 0 CHECK (matches_played >= 0),
  wins INTEGER NOT NULL DEFAULT 0 CHECK (wins >= 0),
  losses INTEGER NOT NULL DEFAULT 0 CHECK (losses >= 0),
  sets_won INTEGER NOT NULL DEFAULT 0 CHECK (sets_won >= 0),
  sets_lost INTEGER NOT NULL DEFAULT 0 CHECK (sets_lost >= 0),
  set_difference INTEGER NOT NULL DEFAULT 0,
  points_for INTEGER NOT NULL DEFAULT 0 CHECK (points_for >= 0),
  points_against INTEGER NOT NULL DEFAULT 0 CHECK (points_against >= 0),
  rating_value NUMERIC(10, 2),
  recalculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Індекси для зовнішніх ключів і типових запитів
CREATE INDEX IF NOT EXISTS idx_players_name ON players (last_name, first_name);
CREATE INDEX IF NOT EXISTS idx_team_members_team_id ON team_members (team_id);
CREATE INDEX IF NOT EXISTS idx_team_members_player_id ON team_members (player_id);
CREATE INDEX IF NOT EXISTS idx_tournament_teams_team_id ON tournament_teams (team_id);
CREATE INDEX IF NOT EXISTS idx_matches_tournament_scheduled ON matches (tournament_id, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_matches_status_scheduled ON matches (status, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_matches_home_team ON matches (home_team_id);
CREATE INDEX IF NOT EXISTS idx_matches_away_team ON matches (away_team_id);
CREATE INDEX IF NOT EXISTS idx_matches_winner_team ON matches (winner_team_id);
CREATE INDEX IF NOT EXISTS idx_match_sets_match_id ON match_sets (match_id);
CREATE INDEX IF NOT EXISTS idx_player_match_stats_match_id ON player_match_stats (match_id);
CREATE INDEX IF NOT EXISTS idx_player_match_stats_player_id ON player_match_stats (player_id);
CREATE INDEX IF NOT EXISTS idx_player_match_stats_team_id ON player_match_stats (team_id);

COMMIT;
