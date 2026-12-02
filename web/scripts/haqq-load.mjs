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
        embedding = CASE WHEN haqq_passages.text_ar = excluded.text_ar THEN haqq_passages.embedding END`,
      [id, b.map((x) => x.ref), b.map((x) => x.ord), b.map((x) => x.ar), b.map((x) => foldAr(x.search ?? x.ar)), b.map((x) => x.grade ?? null), b.map((x) => x.grade_class ?? "none"), b.map((x) => x.url ?? null)]);
  }
}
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
  const sql = neon(DATABASE_URL), db = (t, p) => sql.query(t, p);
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
  if (only.has("thaqalayn")) await loadThaqalayn(db);
  if (only.has("openiti") || books) await loadOpenITI(db, JSON.parse(fs.readFileSync(new URL("data/haqq-catalog.json", root), "utf8")), books);
  let done = 0;
  for (;;) {
    const todo = await db(`SELECT p.id, p.ref, p.text_ar, s.title FROM haqq_passages p JOIN haqq_sources s ON s.id = p.source_id WHERE p.embedding IS NULL OR p.embed_model IS DISTINCT FROM $1 ORDER BY p.id LIMIT 200`, [EMBED_MODEL]);
    if (!todo.length) break;
    for (let i = 0; i < todo.length; i += 50) await (async (part) => {
      for (let n = 0; ; n++) try {
        const vs = await embedTexts(part.map((p) => asDoc(`${p.title} ${p.ref}`, p.text_ar.slice(0, 6000))), GEMINI_API_KEY);
        await db(`UPDATE haqq_passages p SET embedding = v.e::vector, embed_model = $3 FROM unnest($1::bigint[], $2::text[]) AS v(id, e) WHERE p.id = v.id`, [part.map((p) => p.id), vs.map((v) => `[${v.join(",")}]`), EMBED_MODEL]);
        break;
      } catch (e) { if (n >= 7) throw e; await new Promise((r) => setTimeout(r, Math.min(60000, 1500 * 2 ** n))); }
    })(todo.slice(i, i + 50));
    done += todo.length; process.stdout.write(`\rэмбеддинги: ${done}`);
  }
  console.log("\nГотово.", await db(`SELECT s.title, count(*)::int AS n FROM haqq_passages p JOIN haqq_sources s ON s.id = p.source_id GROUP BY 1`));
}
// Книги Thaqalayn: по одной, с паузами, чтобы не упираться в лимит их сервиса
export async function loadThaqalayn(db, fetchJson = fetchThaq) {
  const books = (await fetchJson("allbooks")).filter((b) => !SKIP.has(b.bookId));
  for (const b of books) {
    const info = bookInfo(b);
    const hadiths = await fetchJson(encodeURIComponent(b.bookId));
    const rows = thaqRows(b, Array.isArray(hadiths) ? hadiths : []);
    const expected = b.idRangeMax - b.idRangeMin + 1;
    if (rows.length < expected * 0.9) console.warn(`\n${info.title}: пришло ${rows.length} из ${expected}, проверьте позже`);
    await addPassages(db, await addSource(db, { ...info, ...THAQ_CREDIT, rights_ok: true }), rows);
    process.stdout.write(`\r${info.title}: ${rows.length}                    `);
  }
  console.log();
}
// Классика из OpenITI по реестру data/haqq-catalog.json (группа B)
export async function loadOpenITI(db, catalog, keys, fetchText = fetchOi) {
  const list = catalog.books.filter((b) => b.tier === "B" && (keys ? keys.includes(b.key) : b.default !== false));
  if (keys) for (const k of keys) if (!list.some((b) => b.key === k)) throw new Error(`книги «${k}» нет в реестре`);
  for (const b of list) {
    const { rows, stats } = oiRows(await fetchText(b.openiti.url), b);
    if (rows.length < 20) throw new Error(`${b.title}: всего ${rows.length} отрывков — проверьте файл`);
    const id = await addSource(db, { slug: "oi-" + b.key, title: b.title, category: b.category, author: b.author, ...OI_CREDIT, credit_url: b.openiti.url.replace(/^https:\/\/raw\.githubusercontent\.com\/OpenITI\/([^/]+)\/master\//, "https://github.com/OpenITI/$1/blob/master/"), rights_ok: true });
    await addPassages(db, id, rows);
    process.stdout.write(`\r${b.title}: ${rows.length} отрывков, убрано страниц издателя: ${stats.dropped}                    `);
  }
  console.log();
}
async function fetchOi(url) {
  for (let n = 0; ; n++) {
    const r = await fetch(url, { headers: { "user-agent": "ahlul-al-bayt-haqq-loader" } }).catch(() => null);
    if (r?.ok) return r.text();
    if (n >= 4) throw new Error(`OpenITI ${r?.status ?? "нет ответа"}: ${url}`);
    await new Promise((x) => setTimeout(x, 5000 * 2 ** n));
  }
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
