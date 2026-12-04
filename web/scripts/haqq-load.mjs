// Создаёт схему и загружает корпус. Запуск: npm run haqq:load  (ключи читает из .env.local)
// Повторный запуск продолжает с места остановки.
import fs from "node:fs";
import { neon } from "@neondatabase/serverless";
import { foldAr } from "../lib/haqq/arabic.ts";
import { asDoc, EMBED_MODEL, embedTexts } from "../lib/haqq/gemini.ts";
import { OI_CREDIT, oiRows } from "../lib/haqq/openiti.ts";
import { bookInfo, SKIP, THAQ_API, THAQ_CREDIT, thaqRows } from "../lib/haqq/thaqalayn.ts";

export async function ensure(db, schema) { for (const s of schema.replace(/^\s*--.*$/gm, "").split(/;\s*(?:\n|$)/).map((x) => x.trim()).filter(Boolean)) await db(s); }
export async function addSource(db, s) {
  const [r] = await db(`INSERT INTO haqq_sources (slug,title,category,author,credit,credit_url,license,rights_ok) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
    ON CONFLICT (slug) DO UPDATE SET title=excluded.title, credit=excluded.credit, credit_url=excluded.credit_url, license=excluded.license, rights_ok=excluded.rights_ok RETURNING id`,
    [s.slug, s.title, s.category, s.author ?? null, s.credit, s.credit_url ?? null, s.license, s.rights_ok]);
  return r.id;
}
export async function addPassages(db, id, rows) {
  for (let i = 0; i < rows.length; i += 200) {
    const b = rows.slice(i, i + 200);
    await db(`INSERT INTO haqq_passages (source_id, ref, ord, text_ar, search, grade, grade_class, url) SELECT $1, * FROM unnest($2::text[], $3::int[], $4::text[], $5::text[], $6::text[], $7::text[], $8::text[])
      ON CONFLICT (source_id, ref) DO UPDATE SET text_ar = excluded.text_ar, search = excluded.search, ord = excluded.ord, grade = excluded.grade, grade_class = excluded.grade_class, url = excluded.url,
        embedding = CASE WHEN haqq_passages.text_ar = excluded.text_ar THEN haqq_passages.embedding END
      -- неизменённую строку не переписываем: каждая перезапись оставляет в базе старую копию и съедает место
      WHERE (haqq_passages.text_ar, haqq_passages.search, haqq_passages.ord, haqq_passages.grade, haqq_passages.grade_class, haqq_passages.url)
        IS DISTINCT FROM (excluded.text_ar, excluded.search, excluded.ord, excluded.grade, excluded.grade_class, excluded.url)`,
      [id, b.map((x) => x.ref), b.map((x) => x.ord), b.map((x) => x.ar), b.map((x) => foldAr(x.search ?? x.ar)), b.map((x) => x.grade ?? null), b.map((x) => x.grade_class ?? "none"), b.map((x) => x.url ?? null)]);
  }
}
// Бесплатный Neon перестаёт принимать запись, когда база перерастает 1 ГБ. Перед каждой книгой считаем, хватит ли места
// на её текст и на векторы: её собственные и уже загруженных отрывков, которым вектор ещё не посчитан.
// Цифры замерены на корпусе: ~21 байт на слово текста вместе с индексами, ~3,8 КБ на вектор вместе с индексом HNSW.
export const SPACE = { word: 21, row: 200, vector: 3800 };
export const limitBytes = (env = process.env) => (Number(env.HAQQ_DB_LIMIT_MB) || 950) * 1e6;
const dbState = async (db, slug = "") => (await db(`SELECT pg_database_size(current_database())::float8 AS size,
  (SELECT count(*) FROM haqq_passages WHERE embedding IS NULL)::float8 AS pending,
  (SELECT count(*) FROM haqq_passages p JOIN haqq_sources s ON s.id = p.source_id WHERE s.slug = $1)::float8 AS have`, [slug]))[0];
export async function hasRoom(db, slug, rows, limit) {
  const st = await dbState(db, slug);
  const fresh = Math.max(0, rows.length - st.have) / (rows.length || 1);
  const words = rows.reduce((a, x) => a + (x.ar.match(/\S+/g)?.length ?? 0), 0);
  return st.size + st.pending * SPACE.vector + fresh * (words * SPACE.word + rows.length * (SPACE.row + SPACE.vector)) <= limit;
}
const mb = (b) => Math.round(b / 1e6) + " МБ";
// Тексты Корана: показываем усмани без изменений, ищем по упрощённому письму
export function quranRows(uthmani, clean) {
  const rows = [];
  uthmani.surahs.forEach((s, i) => s.ayahs.forEach((a, k) => rows.push({ ref: `${s.number}:${a.numberInSurah}`, ord: a.number, ar: a.text, search: clean.surahs[i].ayahs[k].text })));
  return rows;
}
// Дуа: соседние строки по четыре, чтобы у отрывка был смысл
export function duaRows(d) {
  const v = d.verses.filter((x) => x.ar), rows = [];
  for (let i = 0; i < v.length; i += 4) { const p = v.slice(i, i + 4); rows.push({ ref: p.length > 1 ? `строки ${i + 1}–${i + p.length}` : `строка ${i + 1}`, ord: i, ar: p.map((x) => x.ar).join(" ") }); }
  return rows;
}

async function main() {
  const { DATABASE_URL, GEMINI_API_KEY } = process.env;
  if (!DATABASE_URL || !GEMINI_API_KEY) { console.error("Нет DATABASE_URL или GEMINI_API_KEY. Заполните .env.local по образцу .env.example."); process.exit(1); }
  const sql = neon(DATABASE_URL), db = (t, p) => retry(() => sql.query(t, p), "Neon");
  const root = new URL("..", import.meta.url);
  await ensure(db, fs.readFileSync(new URL("db/haqq.sql", root), "utf8"));
  const only = new Set((process.argv.find((x) => x.startsWith("--only="))?.slice(7) ?? "quran,duas,thaqalayn,openiti").split(","));
  // --books=wasail,bihar — только эти книги OpenITI («Бихар» загружается только так)
  const books = process.argv.find((x) => x.startsWith("--books="))?.slice(8).split(",");
  const get = async (e) => { const r = await fetch(`https://api.alquran.cloud/v1/quran/${e}`); if (!r.ok) throw new Error("alquran.cloud " + r.status); return (await r.json()).data; };
  if (only.has("quran")) {
  console.log("Коран…");
  const rows = quranRows(await get("quran-uthmani"), await get("quran-simple-clean"));
  if (rows.length !== 6236) throw new Error("Ожидалось 6236 аятов, пришло " + rows.length);
  await addPassages(db, await addSource(db, { slug: "quran", title: "Коран", category: "quran", credit: "Tanzil Project", credit_url: "https://tanzil.net", license: "CC BY 3.0, без изменений", rights_ok: true }), rows);
  }
  if (only.has("duas")) {
  // Тавассуль не загружаем: в арабском тексте пропущены хамзы, нужна вычитка
  const duas = JSON.parse(fs.readFileSync(new URL("data/duas.ar.json", root), "utf8"));
  await addPassages(db, await addSource(db, { slug: "kumayl", title: "Дуа Кумайль", category: "dua", author: "Имам Али (а)", credit: "Ahlul al-Bayt", license: "арабский текст, общественное достояние", rights_ok: true }), duaRows(duas.kumayl));
  }
  const limit = limitBytes(), skipped = [];
  if (only.has("thaqalayn")) skipped.push(...await loadThaqalayn(db, fetchThaq, limit));
  if (only.has("openiti") || books) skipped.push(...await loadOpenITI(db, JSON.parse(fs.readFileSync(new URL("data/haqq-catalog.json", root), "utf8")), books, fetchOi, limit));
  if (skipped.length) console.warn(`\nНе хватило места (предел ${mb(limit)}, меняется через HAQQ_DB_LIMIT_MB), не загружены: ${skipped.join(", ")}`);
  let done = 0;
  for (;;) {
    const st = await dbState(db);
    if (st.size > limit) { console.warn(`\nБаза подошла к пределу (${mb(st.size)} из ${mb(limit)}). Без векторов осталось ${st.pending} отрывков: их находит только поиск по словам.`); break; }
    const todo = await db(`SELECT p.id, p.ref, p.text_ar, s.title FROM haqq_passages p JOIN haqq_sources s ON s.id = p.source_id WHERE p.embedding IS NULL OR p.embed_model IS DISTINCT FROM $1 ORDER BY p.id LIMIT 200`, [EMBED_MODEL]);
    if (!todo.length) break;
    for (let i = 0; i < todo.length; i += 50) await (async (part) => {
      for (let n = 0; ; n++) try {
        const vs = await embedTexts(part.map((p) => asDoc(`${p.title} ${p.ref}`, p.text_ar.slice(0, 6000))), GEMINI_API_KEY);
        await db(`UPDATE haqq_passages p SET embedding = v.e::halfvec, embed_model = $3 FROM unnest($1::bigint[], $2::text[]) AS v(id, e) WHERE p.id = v.id`, [part.map((p) => p.id), vs.map((v) => `[${v.join(",")}]`), EMBED_MODEL]);
        break;
      } catch (e) {
        // 429 бесплатного ключа Gemini — не ошибка, а «подождите»: ждём сколько нужно (дневной лимит сбрасывается в полночь по Тихоокеанскому времени)
        const busy = e?.name === "Busy";
        if (!busy && n >= 7) throw e;
        const ms = busy ? Math.min(300000, 30000 * 2 ** Math.min(n, 4)) : Math.min(60000, 1500 * 2 ** n);
        if (busy) process.stdout.write(`\rэмбеддинги: ${done}, лимит Gemini — жду ${Math.round(ms / 60000 * 10) / 10} мин ${new Date().toLocaleTimeString("ru")}   `);
        await new Promise((r) => setTimeout(r, ms));
      }
    })(todo.slice(i, i + 50));
    done += todo.length; process.stdout.write(`\rэмбеддинги: ${done}`);
  }
  console.log("\nГотово.", await db(`SELECT s.title, count(*)::int AS n FROM haqq_passages p JOIN haqq_sources s ON s.id = p.source_id GROUP BY 1`));
}
// Книги Thaqalayn: по одной, с паузами, чтобы не упираться в лимит их сервиса
export async function loadThaqalayn(db, fetchJson = fetchThaq, limit = Infinity) {
  const books = (await fetchJson("allbooks")).filter((b) => !SKIP.has(b.bookId)), skipped = [];
  for (const b of books) {
    const info = bookInfo(b);
    const hadiths = await fetchJson(encodeURIComponent(b.bookId));
    const rows = thaqRows(b, Array.isArray(hadiths) ? hadiths : []);
    const expected = b.idRangeMax - b.idRangeMin + 1;
    if (rows.length < expected * 0.9) console.warn(`\n${info.title}: пришло ${rows.length} из ${expected}, проверьте позже`);
    if (!await hasRoom(db, info.slug, rows, limit)) { skipped.push(info.title); continue; }
    await addPassages(db, await addSource(db, { ...info, ...THAQ_CREDIT, rights_ok: true }), rows);
    process.stdout.write(`\r${info.title}: ${rows.length}                    `);
  }
  console.log();
  return skipped;
}
// Классика из OpenITI по реестру data/haqq-catalog.json (группа B)
export async function loadOpenITI(db, catalog, keys, fetchText = fetchOi, limit = Infinity) {
  const list = catalog.books.filter((b) => b.tier === "B" && (keys ? keys.includes(b.key) : b.default !== false)), skipped = [];
  if (keys) for (const k of keys) if (!list.some((b) => b.key === k)) throw new Error(`книги «${k}» нет в реестре`);
  for (const b of list) {
    const { rows, stats } = oiRows(await fetchText(b.openiti.url), b);
    if (rows.length < 20) throw new Error(`${b.title}: всего ${rows.length} отрывков — проверьте файл`);
    if (!await hasRoom(db, "oi-" + b.key, rows, limit)) { skipped.push(b.title); continue; }
    const id = await addSource(db, { slug: "oi-" + b.key, title: b.title, category: b.category, author: b.author, ...OI_CREDIT, credit_url: b.openiti.url.replace(/^https:\/\/raw\.githubusercontent\.com\/OpenITI\/([^/]+)\/master\//, "https://github.com/OpenITI/$1/blob/master/"), rights_ok: true });
    await addPassages(db, id, rows);
    process.stdout.write(`\r${b.title}: ${rows.length} отрывков, убрано страниц издателя: ${stats.dropped}                    `);
  }
  console.log();
  return skipped;
}
// Сеть иногда обрывает соединение посреди ответа («terminated»): такие сбои повторяем, остальные ошибки — нет.
// Все запросы загрузчика можно повторять: вставка идёт через ON CONFLICT, векторы перезаписываются.
const TRANSIENT = /terminated|fetch failed|other side closed|socket|ECONNRESET|ETIMEDOUT|EAI_AGAIN|UND_ERR|network|\b(?:429|50[234])\b/i;
export async function retry(f, what, tries = 6, wait = 5000) {
  for (let n = 0; ; n++) {
    try { return await f(); } catch (e) {
      const msg = `${e?.message ?? e} ${e?.cause?.code ?? e?.cause?.message ?? ""}`;
      if (n + 1 >= tries || !TRANSIENT.test(msg)) throw e;
      console.warn(`\n${what}: ${msg.trim()}, повтор через ${Math.round(wait * 2 ** n / 1000)} с`);
      await new Promise((x) => setTimeout(x, wait * 2 ** n));
    }
  }
}
async function fetchOi(url) {
  return retry(async () => {
    const r = await fetch(url, { headers: { "user-agent": "ahlul-al-bayt-haqq-loader" } });
    if (!r.ok) throw new Error(`OpenITI ${r.status}: ${url}`);
    return r.text();
  }, "OpenITI");
}
async function fetchThaq(path) {
  for (let n = 0; ; n++) {
    await new Promise((r) => setTimeout(r, 1500));
    const r = await fetch(THAQ_API + path, { headers: { "user-agent": "ahlul-al-bayt-haqq-loader" } }).catch(() => null);
    if (r?.ok) return r.json();
    if (n >= 5) throw new Error(`thaqalayn-api ${r?.status ?? "нет ответа"}: ${path}`);
    await new Promise((x) => setTimeout(x, 5000 * 2 ** n));
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error("\n" + e.message); process.exit(1); });
