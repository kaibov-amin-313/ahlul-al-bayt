const FOLD: Record<string, string> = { "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ى": "ي", "ئ": "ي", "ؤ": "و", "ة": "ه" };
// Огласовки, коранические знаки, татвиль и хамза не участвуют в сравнении
const SKIP = /[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed\u0621\u200b-\u200f\u2060\ufeff]/;

// Нормализованный текст и карта «символ → место в исходном тексте»
export function fold(s: string) {
  let out = ""; const map: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (SKIP.test(c)) continue;
    if (/[\u0620-\u064a\u0671-\u06d3]/.test(c)) { out += FOLD[c] ?? c; map.push(i); }
    else if (out && out[out.length - 1] !== " ") { out += " "; map.push(i); }
  }
  if (out.endsWith(" ")) { out = out.slice(0, -1); map.pop(); }
  return { out, map };
}
export const foldAr = (s: string) => fold(s).out;

// Где в отрывке стоит цитата: только целые слова, не меньше двух и не короче восьми букв
export function locate(text: string, quote: string): [number, number] | null {
  const q = foldAr(quote);
  if (q.split(" ").length < 2 || q.replace(/ /g, "").length < 8) return null;
  const { out, map } = fold(text);
  const at = ` ${out} `.indexOf(` ${q} `);
  if (at < 0) return null;
  let end = map[at + q.length - 1] + 1;
  while (end < text.length && SKIP.test(text[end])) end++;
  return [map[at], end];
}

const PRE = ["", "ال", "و", "وال", "ف", "فال", "ب", "بال", "ل", "لل", "ك"];
// Ключевые слова → tsquery: слова с частыми приставками, окончания свободные
export function tsquery(words: string[]) {
  const t = new Set<string>();
  for (const w of words.slice(0, 8)) {
    const parts = foldAr(w).split(" ").filter((x) => x.length >= 3).slice(0, 3);
    if (parts.length) t.add("(" + parts.map((p) => { const base = p.startsWith("ال") && p.length > 4 ? p.slice(2) : p; return "(" + PRE.map((x) => `'${x}${base}':*`).join("|") + ")"; }).join("&") + ")");
  }
  return [...t].join("|");
}
