-- Схема Haqq для Postgres (Neon) с pgvector. Повторный запуск безопасен.
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS haqq_sources (
  id          serial PRIMARY KEY,
  slug        text NOT NULL UNIQUE,
  title       text NOT NULL,
  category    text NOT NULL CHECK (category IN ('quran','tafsir','hadith','dua','nahj','history','fiqh','kalam')),
  author      text,
  translator  text,
  credit      text NOT NULL,          -- кого указать под текстом
  credit_url  text,
  license     text NOT NULL,
  rights_ok   boolean NOT NULL DEFAULT false  -- в поиск попадает только текст с подтверждёнными правами
);

CREATE TABLE IF NOT EXISTS haqq_passages (
  id          bigserial PRIMARY KEY,
  source_id   int NOT NULL REFERENCES haqq_sources(id) ON DELETE CASCADE,
  ref         text NOT NULL,
  ord         int NOT NULL,
  text_ar     text NOT NULL,          -- показываем дословно, без изменений
  text_ru     text,                   -- перевод, только с согласия переводчика
  search      text NOT NULL,          -- нормализованный арабский, только для поиска
  grade       text,
  embedding   vector(768),
  embed_model text,
  fts         tsvector GENERATED ALWAYS AS (to_tsvector('simple', search)) STORED,
  UNIQUE (source_id, ref)
);
-- оценка достоверности: strong — есть оценка «достоверный/хороший/надёжный», weak — только слабые, none — оценок нет
ALTER TABLE haqq_passages ADD COLUMN IF NOT EXISTS grade_class text NOT NULL DEFAULT 'none';
ALTER TABLE haqq_passages ADD COLUMN IF NOT EXISTS url text;
CREATE INDEX IF NOT EXISTS haqq_passages_fts ON haqq_passages USING gin (fts);
CREATE INDEX IF NOT EXISTS haqq_passages_vec ON haqq_passages USING hnsw (embedding vector_cosine_ops);

-- Счётчики лимитов. Вопросы и ответы не храним; вместо IP лежит HMAC.
CREATE TABLE IF NOT EXISTS haqq_usage (
  scope        text NOT NULL,
  key          text NOT NULL,
  window_start timestamptz NOT NULL,
  count        int NOT NULL,
  PRIMARY KEY (scope, key)
);
