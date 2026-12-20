import data from "@/data/bihar.json";
import { biharPageUrl } from "@/lib/bihar/parse.mjs";

export type TocItem = { t: string; p: number; l: number };
export type VolInfo = { v: number; first: number; last: number; n: number; toc: TocItem[] };
export const vols = data.vols as VolInfo[];
export const getVol = (v: number) => vols.find((x) => x.v === v);
export const pagesTotal = vols.reduce((s, x) => s + x.n, 0);
// Тема тома для списка: «китаб» (книга внутри свода), если том с него начинается, иначе первый заголовок тома
export const volTheme = (x: VolInfo) => (x.toc.find((t) => t.p === x.toc[0]?.p && /^كتاب/.test(t.t)) ?? x.toc[0])?.t ?? "";

export const BIHAR = {
  title: "Бихар аль-анвар",
  ar: "بحار الأنوار",
  arFull: "بحار الأنوار الجامعة لدرر أخبار الأئمة الأطهار",
  by: "Аллама Мухаммад-Бакир аль-Маджлиси (1037–1110 г. х.)",
  edition: "Второе исправленное издание, Бейрут, 1403/1983",
  // Одной строкой — то, что нужно по лицензии CC BY-NC-SA: автор оцифровки, лицензия, что изменено
  credit: "Арабский текст — общественное достояние. Цифровой текст — OpenITI, лицензия CC BY-NC-SA 4.0; убраны разметка и номера сносок редакторов.",
  creditUrl: biharPageUrl(),
};
