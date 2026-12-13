import data from "@/data/nauha.json";
import type { Verse } from "@/lib/duas";

// Нохи и марсии: аудио + текст строками.
// Каждая строка: ar — оригинал арабской вязью (арабский, фарси, урду), tr — транскрипция, ru — перевод
// (или оригинал, если ноха на русском/азербайджанском латиницей).
// audio — путь в public/ (например "/nauha/ya-husayn.mp3") или полный адрес файла.
// Добавлять только записи и тексты, на которые есть право: свои, общественное достояние или с разрешения автора.
export type Nauha = {
  slug: string;
  title: string;                 // название по-русски
  orig?: string;                 // название в оригинале
  kind: "Ноха" | "Марсия";
  by: string;                    // исполнитель
  lang: string;                  // язык оригинала: «Арабский», «Фарси», «Урду», «Азербайджанский»…
  about?: string;                // пара слов: о ком, к какому дню
  audio: string;
  rights: string;                // чьё разрешение / откуда запись — показывается под плеером
  lines: Verse[];
};
export const nauha = data as Nauha[];
export const getNauha = (slug: string) => nauha.find((n) => n.slug === slug) ?? null;
