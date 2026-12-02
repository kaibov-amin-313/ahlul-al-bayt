import data from "@/data/books.json";
export type Book = { id: string; lang: string; title: string; theme: string; pages: number; mb: number; file: string; by?: string; tr?: string };
export const books = data as Book[];
export const LANGS: Record<string, string> = { ru: "Русский", az: "Азербайджанский", tj: "Таджикский", uz: "Узбекский" };
export const HTML_LANG: Record<string, string> = { ru: "ru", az: "az", tj: "ru", uz: "uz-Cyrl" };
export const THEMES: Record<string, string> = { quran: "Коран и тафсир", hadith: "Хадисы и изречения", ahl: "Ахль аль-Байт", aqida: "Вероучение", fiqh: "Фикх", dua: "Дуа и зияраты", ethics: "Нравственность", family: "Семья", history: "История", dialog: "Диалог и общество", kids: "Детям", lang: "Язык" };
export const plural = (n: number, [a, b, c]: string[]) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c}`;
export const pagesRu = (n: number) => plural(n, ["страница", "страницы", "страниц"]);
