export type Db = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;
export type Passage = { id: number; ref: string; text_ar: string; text_ru: string | null; grade: string | null; grade_class?: string; url?: string | null; title: string; category: string; author: string | null; credit: string; credit_url: string | null; license?: string | null };
export type Cite = { n: number; hl: [number, number] };
export type Claim = { text: string; cites: Cite[] };
export type Source = { n: number; ref: string; ar: string; ru: string | null; grade: string | null; title: string; category: string; author: string | null; credit: string; creditUrl: string | null; license?: string | null; url: string | null };
export type Result = { status: "answered" | "not_found" | "needs_scholar"; claims: Claim[]; sources: Source[]; dropped?: number; demo?: boolean };
export const CATEGORIES: Record<string, string> = { quran: "Коран", tafsir: "Тафсир", hadith: "Хадисы", dua: "Дуа", nahj: "Нахдж аль-Балага", history: "История", fiqh: "Фикх", kalam: "Калам" };
export interface Llm { embed(q: string): Promise<number[]>; plan(system: string, user: string, schema: object): Promise<unknown>; answer(system: string, user: string, schema: object): Promise<unknown> }
export class Busy extends Error {}
