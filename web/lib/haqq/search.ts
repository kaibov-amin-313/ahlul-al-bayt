import { tsquery } from "./arabic.ts";
import type { Db, Passage } from "./types.ts";

// Смысл и слова дают несопоставимые оценки, поэтому складываем места в списках (RRF), а не сами оценки
// strict: хадисы только с оценкой достоверности; Коран, Нахдж аль-Балага и дуа это не ограничивает
export async function search(db: Db, vector: number[], words: string[], categories: string[] | null, limit = 8, strict = true): Promise<Passage[]> {
  const rows = await db(
    `WITH ok AS (
       SELECT p.id, p.embedding, p.fts FROM haqq_passages p JOIN haqq_sources s ON s.id = p.source_id
       WHERE s.rights_ok AND ($3::text[] IS NULL OR s.category = ANY($3::text[])) AND (NOT $5::boolean OR s.category <> 'hadith' OR p.grade_class = 'strong')
     ), sem AS (
       SELECT id, row_number() OVER (ORDER BY d) AS r FROM (SELECT id, embedding <=> $1::vector AS d FROM ok WHERE embedding IS NOT NULL ORDER BY d LIMIT 40) a
     ), kw AS (
       SELECT id, row_number() OVER (ORDER BY k DESC, id) AS r FROM (SELECT id, ts_rank(fts, to_tsquery('simple', $2)) AS k FROM ok WHERE $2 <> '' AND fts @@ to_tsquery('simple', $2) ORDER BY k DESC, id LIMIT 40) b
     ), best AS (
       SELECT id, sum(1.0 / (60 + r)) AS score FROM (SELECT * FROM sem UNION ALL SELECT * FROM kw) u GROUP BY id ORDER BY score DESC, id LIMIT $4
     )
     SELECT p.id, p.ref, p.text_ar, p.text_ru, p.grade, p.grade_class, p.url, s.title, s.category, s.author, s.credit, s.credit_url, s.license
     FROM best JOIN haqq_passages p USING (id) JOIN haqq_sources s ON s.id = p.source_id ORDER BY best.score DESC, p.id`,
    [`[${vector.join(",")}]`, tsquery(words), categories?.length ? categories : null, limit, strict],
  );
  return rows as unknown as Passage[];
}
