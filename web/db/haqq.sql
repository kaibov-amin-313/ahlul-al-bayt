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
  embedding   halfvec(768),           -- половинная точность: вдвое меньше места, поиск почти не меняется
  embed_model text,
  UNIQUE (source_id, ref)
);
-- оценка достоверности: strong — есть оценка «достоверный/хороший/надёжный», weak — только слабые, none — оценок нет
ALTER TABLE haqq_passages ADD COLUMN IF NOT EXISTS grade_class text NOT NULL DEFAULT 'none';
ALTER TABLE haqq_passages ADD COLUMN IF NOT EXISTS url text;
-- Поиск по словам идёт по индексу от выражения: отдельная колонка tsvector заняла бы ещё ~2 КБ на отрывок
CREATE INDEX IF NOT EXISTS haqq_passages_words ON haqq_passages USING gin (to_tsvector('simple', search));
CREATE INDEX IF NOT EXISTS haqq_passages_vec ON haqq_passages USING hnsw (embedding halfvec_cosine_ops);
-- С фильтром по разделам индекс добирает кандидатов, пока не наберёт нужное число (pgvector 0.8+)
DO $$ BEGIN EXECUTE format('ALTER DATABASE %I SET hnsw.iterative_scan = relaxed_order', current_database()); EXCEPTION WHEN others THEN RAISE NOTICE 'hnsw.iterative_scan не включён: %', SQLERRM; END $$;

-- Счётчики лимитов. Вопросы и ответы не храним; вместо IP лежит HMAC.
CREATE TABLE IF NOT EXISTS haqq_usage (
  scope        text NOT NULL,
  key          text NOT NULL,
  window_start timestamptz NOT NULL,
  count        int NOT NULL,
  PRIMARY KEY (scope, key)
);

-- Машинный перевод страниц «Бихар аль-анвар»: переводим только по просьбе читателя и храним, чтобы не переводить дважды
CREATE TABLE IF NOT EXISTS bihar_tr (
  v          int NOT NULL,
  p          int NOT NULL,
  ru         jsonb NOT NULL,          -- перевод по абзацам страницы, null там, где модель абзац пропустила
  model      text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (v, p)
);
