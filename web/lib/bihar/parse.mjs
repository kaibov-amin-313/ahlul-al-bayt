// «Бихар аль-анвар» аль-Маджлиси из корпуса OpenITI → тома, страницы, абзацы и заголовки.
// Чистый JS без TypeScript: разбор запускается при сборке сайта (scripts/bihar-build.mjs), а там Node может быть 20-й.
// Очистка текста повторяет cleanOi из lib/haqq/openiti.ts: те же правила, что у Haqq.
//
// В этом файле метка PageVxxPyyy стоит в КОНЦЕ страницы: всё, что выше неё, — страница yyy тома xx
// (второе исправленное издание, Бейрут, 1403/1983 — ссылки «т. N, с. M» совпадают с печатными).
// Сноски современных редакторов в файл не вошли: остались только их номера «(1)», их убираем.

export const BIHAR_SRC = {
  commit: "5f0ad1a400a0a0b4cad9c71b25a10d04be3de368",
  path: "data/1111Majlisi/1111Majlisi.BiharAnwar/1111Majlisi.BiharAnwar.Shia001432Vols-ara1",
};
export const biharRawUrl = () => `https://raw.githubusercontent.com/OpenITI/1125AH/${BIHAR_SRC.commit}/${BIHAR_SRC.path}`;
export const biharPageUrl = () => `https://github.com/OpenITI/1125AH/blob/${BIHAR_SRC.commit}/${BIHAR_SRC.path}`;

// Фильтр «выходных данных» из openiti.ts здесь не нужен: в этом файле нет страниц современного издания,
// а его слова совпадают с текстом самого автора («اختلفنا» содержит «تلفن», «الهاتف» — голос из сокрытого).
// Пометки редактора (разночтения рукописей «(7) في (ك): …», отсылки «(2) " ج 1 ص 139 "») — убираем.
const EDITOR_NOTE = /^\(\d{1,3}\)\s*(?:في\s*\([^)]{1,4}\)|"?\s*ج\s*\d+\s*ص\s*\d+)/;

export function clean(s) {
  return s
    .replace(/&lt;.*?&gt;/g, " ")
    .replace(/<\/?(?:a|span)\b[^>]*>/g, "")
    .replace(/&(?:amp|quot|nbsp|#\d+);/g, " ")
    .replace(/\|?(?:PARATEXT|EDITOR)\||\[INTRODUCTION\]/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)|\[empty\]|\bAUTO\b/g, " ")
    .replace(/\bms\d+\b|NoteV ?(?:\w{2}P[\d٠-٩]+N[\d٠-٩]+)?/g, " ")
    .replace(/@[A-Z]+\d*@?|\$[A-Z]+\$/g, " ")
    .replace(/\([\d٠-٩]{1,3}\)/g, " ")
    .replace(/^[#|$\s]+/, "")
    .replace(/[ \t ]+/g, " ")
    .replace(/ ([،.:؛؟!)\]])/g, "$1")
    .trim();
}

// Заголовок для оглавления: без звёздочек и скобок-украшений «* (كتاب النبوة) *», «{باب 2}»
export function tocLabel(s) {
  const t = s.replace(/[*{}"]/g, " ").replace(/\)\s*\(/g, " ").replace(/\s+/g, " ").trim()
    .replace(/^[([]\s*/, "").replace(/\s*[)\]]$/, "").replace(/^\(?\s*(باب|أبواب|كتاب)\s*(\d+)\s*\)?\s*\(?/, (_, w, n) => `${w} ${n} — `);
  // скобки в конце, оставшиеся без пары после чистки украшений
  const open = (t.match(/\(/g) ?? []).length, close = (t.match(/\)/g) ?? []).length;
  return (close > open ? t.replace(/\)(?=[^)]*$)/, "") : t).replace(/ — $/, "").replace(/\s*-\s*\d+\s*-?\s*$/, "").trim();
}
// Строка заголовка в OpenITI часто тянет за собой начало главы: «(باب …) 1 - الكافي: …» или «… الآيات: …».
// Делим на название и текст: название уходит в заголовок и оглавление, остальное — обычный абзац.
export function splitHead(t) {
  const s = t.replace(/^-?\s*\d+\s*[-.]\s*/, "");
  const m = /\s(?:1\s*-\s|الآيات\s*[:،]|أقول\s*:)/.exec(s);
  if (!m || m.index < 8) return [s, ""];
  return [s.slice(0, m.index).trim(), s.slice(m.index).trim()];
}

// «[المجلد الثالث]», «[الجزء الثامن عشر]» — метки тома, их заменяет навигация по томам
const VOL_LABEL = /^\[?\s*(?:المجلد|الجزء)\s[^\]]*\]?$/;

/**
 * @returns {{ vols: Map<number, { pages: { p: number, b: (string | { h: string, l: number })[] }[] }>, dropped: number }}
 * b — блоки страницы: строка — абзац, { h, l } — заголовок уровня l (1–3).
 */
export function parseBihar(raw) {
  const body = (raw.split("#META#Header#End#")[1] ?? raw).split(/^#####ENDNOTES#/m)[0].replace(/\r/g, "").replace(/\n~~/g, " ");
  const vols = new Map();
  let blocks = [], dropped = 0;
  const flush = (v, p) => {
    const b = blocks; blocks = [];
    if (!b.length) return;
    if (!vols.has(v)) vols.set(v, { pages: [] });
    vols.get(v).pages.push({ p, b });
  };
  for (const line of body.split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#META")) continue;
    const head = /^### \|/.exec(t) ? (/^### (\|+)/.exec(t)[1].length) : 0;
    const parts = t.split(/(PageV\d+P\d+)/);
    parts.forEach((part, i) => {
      if (i % 2) { const m = /PageV(\d+)P(\d+)/.exec(part); flush(+m[1], +m[2]); return; }
      const src = (head && i === 0 ? part.replace(/^### \|+/, "") : part).replace(/^[#$\s]+/, "");
      if (i === 0 && EDITOR_NOTE.test(src)) { dropped++; return; }
      const text = clean(src);
      if (!/[ء-ي]/.test(text) || /[A-Za-z]{3,}.*[A-Za-z]{3,}/.test(text)) return;
      if (head && i === 0) {
        if (VOL_LABEL.test(text)) return;
        const [h0, rest] = splitHead(text);
        const h = h0.replace(/^\[\s*/, "").replace(/\s*\]$/, ""); // «[أحوال الأئمة]» — скобки издателя
        blocks.push({ h, l: Math.min(3, head) });
        if (rest) blocks.push(rest);
      }
      else blocks.push(text); // абзац, перенесённый через метку страницы, на новой странице идёт отдельным блоком
    });
  }
  // текст после последней метки не берём: у этого файла там ничего нет, а у других — приложения издателя
  return { vols, dropped };
}

// Оглавление тома: заголовки с номером страницы
export function volumeToc(vol) {
  const toc = [];
  for (const { p, b } of vol.pages) for (const x of b) if (typeof x !== "string") {
    const t = tocLabel(x.h);
    if (t.length >= 3) toc.push({ t: t.length > 140 ? t.slice(0, 137).replace(/\s+\S*$/, "") + "…" : t, p, l: x.l });
  }
  return toc;
}

// Текст страницы для поиска: то же упрощённое письмо, что foldAr в lib/haqq/arabic.ts
// (без огласовок и хамзы, أإآ→ا, ى ئ→ي, ؤ→و, ة→ه; всё, что не буква, — пробел). Совпадение проверяет tests/bihar.test.mjs.
const FOLD = { "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ى": "ي", "ئ": "ي", "ؤ": "و", "ة": "ه" };
const SKIP = /[ؐ-ؚـً-ٰٟۖ-ۭء​-‏⁠﻿]/;
export function foldSearch(s) {
  let out = "";
  for (const c of s) {
    if (SKIP.test(c)) continue;
    if (/[ؠ-يٱ-ۓ]/.test(c)) out += FOLD[c] ?? c;
    else if (out && out[out.length - 1] !== " ") out += " ";
  }
  return out.trimEnd();
}
export const pageText = (b) => b.map((x) => (typeof x === "string" ? x : x.h)).join("\n");
