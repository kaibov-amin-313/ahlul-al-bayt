import fs from "node:fs";
import path from "node:path";
import ar from "@/data/duas.ar.json";

// section — заголовок части, note — указание читающему (когда что прочитать, сколько раз)
export type Verse = { section?: string; note?: string; ar?: string; tr?: string; ru?: string };
export type Dua = { title: string; ar: string; group: string; desc: string; verses: Verse[] };
export const GROUPS = ["Дуа", "Рамадан", "Мунаджаты", "Сахифа Саджадия", "Зияраты"];
export const duas = ar as Record<string, Dua>;

// Перевод и транскрипция дуа — работа проекта. На сайте они видны при DUA_RIGHTS=1, в next dev — всегда.
export const showTranslation = process.env.NODE_ENV === "development" || process.env.DUA_RIGHTS === "1";

// Хадис аль-Киса есть только по-русски: без перевода показывать нечего
export const listed = Object.entries(duas).filter(([, d]) => showTranslation || d.verses.some((v) => v.ar));

export function getDua(slug: string): Dua | null {
  const base = listed.find(([s]) => s === slug)?.[1] ?? null;
  if (!base || !showTranslation) return base;
  const full = JSON.parse(fs.readFileSync(path.join(process.cwd(), "../data/duas.json"), "utf8"));
  return { ...base, verses: full[slug].verses };
}
