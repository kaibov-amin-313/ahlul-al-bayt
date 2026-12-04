import fs from "node:fs";
import path from "node:path";
import ar from "@/data/duas.ar.json";

export type Verse = { section?: string; ar?: string; tr?: string; ru?: string };
export type Dua = { title: string; ar: string; desc: string; verses: Verse[] };
export const duas = ar as Record<string, Dua>;

// Перевод и транскрипция взяты с arsh313.com. Публиковать их можно только с согласия автора.
// Пока согласия нет, они видны лишь в локальном предпросмотре (next dev). После согласия: DUA_RIGHTS=1.
export const showTranslation = process.env.NODE_ENV === "development" || process.env.DUA_RIGHTS === "1";

export function getDua(slug: string): Dua | null {
  const base = Object.hasOwn(duas, slug) ? duas[slug] : null;
  if (!base || !showTranslation) return base;
  const full = JSON.parse(fs.readFileSync(path.join(process.cwd(), "../data/duas.json"), "utf8"));
  return { ...base, verses: full[slug].verses };
}
