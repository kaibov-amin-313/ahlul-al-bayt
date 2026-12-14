// Поиск по «Бихар аль-анвар» без базы данных: весь текст в упрощённом письме (~50 млн знаков) держим в памяти функции
// и проходим регулярными выражениями — это десятки миллисекунд. Файлы собирает scripts/bihar-build.mjs.
import fs from "node:fs";
import path from "node:path";
import index from "@/data/bihar.json";
import { fold } from "@/lib/haqq/arabic";
import { phraseRe, terms, wordRe } from "@/lib/bihar/query";
import { pageText } from "@/lib/bihar/parse.mjs";

type Vol = { v: number; p: number[]; t: string; starts: number[] };
type Page = { p: number; b: (string | { h: string; l: number })[] };
export type Hit = { v: number; p: number; pre: string; hit: string; post: string };
export type Found = { total: number; more: boolean; hits: Hit[] };

const pad = (v: number) => String(v).padStart(3, "0");
const dir = (d: string) => path.join(process.cwd(), d);
let vols: Vol[] | null = null;
function load() {
  if (vols) return vols;
  vols = index.vols.map(({ v }) => {
    const s = JSON.parse(fs.readFileSync(path.join(dir("bihar-search"), `s${pad(v)}.json`), "utf8")) as Omit<Vol, "starts">;
    const starts = [0];
    for (let i = s.t.indexOf("\n"); i >= 0; i = s.t.indexOf("\n", i + 1)) starts.push(i + 1);
    return { ...s, starts };
  });
  return vols;
}
// исходный текст нужен только для отрывка под найденной страницей; держим последние тома
const pages = new Map<number, Page[]>();
export function volPages(v: number) {
  let p = pages.get(v);
  if (!p) {
    p = (JSON.parse(fs.readFileSync(path.join(dir("public/bihar"), `v${pad(v)}.json`), "utf8")) as { pages: Page[] }).pages;
    pages.set(v, p);
    if (pages.size > 12) pages.delete(pages.keys().next().value!);
  }
  return p;
}

function snippet(text: string, words: string[], phrase: RegExp | null) {
  const { out, map } = fold(text);
  // где показать: фраза целиком, иначе самое длинное (редкое) слово; выделяем до конца слова
  const m = (phrase && phrase.exec(out)) || wordRe([...words].sort((a, b) => b.length - a.length)[0], "").exec(out);
  let at = -1, len = 0;
  if (m) {
    at = m.index + (m[0].length - m[0].trimStart().length);
    const end = out.indexOf(" ", at + m[0].trimStart().length - 1);
    len = (end < 0 ? out.length : end) - at;
  }
  if (at < 0) return { pre: "", hit: "", post: text.slice(0, 220) };
  const a = map[at];
  let b = map[Math.min(out.length - 1, at + len - 1)] + 1;
  // огласовки и хамза в конце слова в упрощённом письме выпали — возвращаем их в выделение
  while (b < text.length && /[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed\u0621]/.test(text[b])) b++;
  let s = Math.max(0, a - 110), e = Math.min(text.length, b + 170);
  if (s > 0) s = text.indexOf(" ", s) + 1; if (e < text.length) e = Math.max(b, text.lastIndexOf(" ", e));
  return { pre: (s > 0 ? "… " : "") + text.slice(s, a), hit: text.slice(a, b), post: text.slice(b, e) + (e < text.length ? " …" : "") };
}

/** Все слова запроса на одной странице. Страницы по порядку томов; from — сколько уже показано. */
export function searchBihar(q: string, from = 0, size = 30, vol?: number): Found {
  const words = terms(q);
  if (!words.length) return { total: 0, more: false, hits: [] };
  const all: [Vol, number, number][] = [];
  const rest = words.slice(1).map((w) => wordRe(w, "")), phrase = phraseRe(q);
  for (const V of load()) {
    if (vol && V.v !== vol) continue;
    const re = wordRe(words[0]);
    let last = -1;
    for (let m = re.exec(V.t); m; m = re.exec(V.t)) {
      // номер страницы по позиции: двоичный поиск по началам строк
      let lo = 0, hi = V.starts.length - 1;
      while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (V.starts[mid] <= m.index + 1) lo = mid; else hi = mid - 1; }
      if (lo === last) continue;
      last = lo;
      const end = lo + 1 < V.starts.length ? V.starts[lo + 1] - 1 : V.t.length;
      const page = V.t.slice(V.starts[lo], end);
      if (rest.every((r) => r.test(page))) all.push([V, lo, phrase && phrase.test(page) ? 0 : 1]);
      re.lastIndex = end;
    }
  }
  // сначала страницы, где фраза стоит целиком, дальше по порядку томов
  all.sort((a, b) => a[2] - b[2]);
  const hits = all.slice(from, from + size).map(([V, i]) => {
    const pg = volPages(V.v).find((x) => x.p === V.p[i]);
    return { v: V.v, p: V.p[i], ...snippet(pg ? pageText(pg.b) : "", words, phrase) };
  });
  return { total: all.length, more: from + size < all.length, hits };
}

/**
 * Для Haqq: лучшие страницы по ключевым словам, которые подобрала модель (2–6 слов или выражений).
 * Все слова сразу на странице бывают редко, поэтому считаем, сколько разных слов совпало, и берём страницы с наибольшим числом.
 */
export function rankBihar(words: string[], k = 3): { v: number; p: number; text: string }[] {
  const res = words.slice(0, 6).map((w) => (w.trim().includes(" ") ? phraseRe(w, "g") : terms(w).map((t) => wordRe(t))[0]) ?? null).filter((r): r is RegExp => !!r);
  if (!res.length) return [];
  const score = new Map<string, { v: Vol; i: number; set: Set<number>; n: number }>();
  for (const V of load()) res.forEach((re, j) => {
    re.lastIndex = 0;
    for (let m = re.exec(V.t); m; m = re.exec(V.t)) {
      let lo = 0, hi = V.starts.length - 1;
      while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (V.starts[mid] <= m.index + 1) lo = mid; else hi = mid - 1; }
      const key = V.v + ":" + lo, s = score.get(key) ?? { v: V, i: lo, set: new Set<number>(), n: 0 };
      s.set.add(j); s.n++; score.set(key, s);
    }
  });
  const need = Math.min(2, res.length);
  return [...score.values()].filter((s) => s.set.size >= need).sort((a, b) => b.set.size - a.set.size || b.n - a.n).slice(0, k)
    .map(({ v: V, i }) => { const pg = volPages(V.v).find((x) => x.p === V.p[i]); return { v: V.v, p: V.p[i], text: pg ? pageText(pg.b) : "" }; })
    .filter((x) => x.text);
}
