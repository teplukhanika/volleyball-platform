-- Таблиця кешування AI-розборів матчів і гравців (економія токенів та миттєва відповідь)
BEGIN;

CREATE TABLE IF NOT EXISTS ai_insights_cache (
  id BIGSERIAL PRIMARY KEY,
  entity_type VARCHAR(20) NOT NULL CHECK (entity_type IN ('match', 'player')),
  entity_id BIGINT NOT NULL,
  lang VARCHAR(5) NOT NULL DEFAULT 'uk',
  model_name VARCHAR(80) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (entity_type, entity_id, lang)
);

CREATE INDEX IF NOT EXISTS idx_ai_insights_lookup ON ai_insights_cache (entity_type, entity_id, lang);

COMMIT;
