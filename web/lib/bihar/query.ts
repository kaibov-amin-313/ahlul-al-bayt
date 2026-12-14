// Разбор поискового запроса по «Бихару» — общий для сервера (поиск) и браузера (подсветка на странице)
import { fold, foldAr } from "../haqq/arabic.ts";

// Слово находит и формы с приставками: «علم» → «العلم», «والعلم», «بالعلم»; окончания свободные
export const PRE = "(?:[وف]?(?:[بلك]|ال|لل|بال|كال)?)";
const stem = (w: string) => (w.startsWith("ال") && w.length > 4 ? w.slice(2) : w);
// Короткие слова («من», «في», «عن») есть почти на каждой странице: обязательными их не делаем,
// они участвуют только в поиске фразы целиком
export function terms(q: string) {
  const all = [...new Set(foldAr(q).split(" ").filter((w) => w.length >= 2))].map(stem);
  const long = all.filter((w) => w.length >= 3);
  return (long.length ? long : all).slice(0, 6);
}
export const wordRe = (w: string, flags = "g") => new RegExp(`(?:^|[ \\n])${PRE}${w}`, flags);
// Фраза целиком: слова подряд, у каждого свои приставки и окончания
export function phraseRe(q: string, flags = "") {
  const w = foldAr(q).split(" ").filter(Boolean).map(stem);
  return w.length > 1 ? new RegExp(`(?:^|[ \\n])${w.map((x) => PRE + x + "\\S*").join(" ")}`, flags) : null;
}

const TAIL = /[ؐ-ؚـً-ٰٟۖ-ۭء]/;
/** Где в исходном тексте стоят найденные слова: [начало, конец) целыми словами */
export function marks(text: string, q: string): [number, number][] {
  const { out, map } = fold(text), res: [number, number][] = [];
  const res0 = [phraseRe(q, "g"), ...terms(q).map((w) => wordRe(w))].filter(Boolean) as RegExp[];
  for (const re of res0) for (let m = re.exec(out); m; m = re.exec(out)) {
    const at = m.index + (m[0].length - m[0].trimStart().length);
    let end = out.indexOf(" ", at + m[0].trimStart().length - 1); if (end < 0) end = out.length;
    let b = map[end - 1] + 1;
    while (b < text.length && TAIL.test(text[b])) b++;
    res.push([map[at], b]);
  }
  // пересечения сливаем: фраза поглощает свои слова
  res.sort((a, b) => a[0] - b[0]);
  const out2: [number, number][] = [];
  for (const r of res) { const l = out2[out2.length - 1]; if (l && r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else out2.push([...r]); }
  return out2;
}
