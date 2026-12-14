import { answer, type Extra } from "./answer.ts";
import { DAY_LIMIT, USER_LIMIT, USER_WINDOW } from "./config.ts";
import { ipKey, refund, sweep, take } from "./limits.ts";
import { CATEGORIES, type Db, type Llm, type Result } from "./types.ts";

type Out = { status: number; body: Result | { error: string; wait?: number } };
const plural = (n: number, [a, b, c]: [string, string, string]) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c}`;
export const human = (s: number) => (s < 3600 ? plural(Math.ceil(s / 60), ["минуту", "минуты", "минут"]) : plural(Math.ceil(s / 3600), ["час", "часа", "часов"]));

export function parse(body: unknown): { question: string; categories: string[] | null; strict: boolean } | string {
  const b = (body ?? {}) as { question?: unknown; categories?: unknown; strict?: unknown };
  const q = typeof b.question === "string" ? b.question.replace(/[\u0000-\u001f\u007f\s]+/g, " ").trim() : "";
  if (q.length < 3) return "Напишите вопрос чуть подробнее.";
  if (q.length > 500) return "Вопрос длиннее 500 знаков. Сократите его, пожалуйста.";
  const c = Array.isArray(b.categories) ? b.categories.filter((x): x is string => typeof x === "string" && Object.hasOwn(CATEGORIES, x)) : [];
  return { question: q, categories: c.length ? [...new Set(c)] : null, strict: b.strict !== false };
}

export async function handle(db: Db, llm: Llm, body: unknown, ip: string, secret: string, extra?: Extra): Promise<Out> {
  const p = parse(body);
  if (typeof p === "string") return { status: 400, body: { error: p } };
  const key = ipKey(ip, secret);
  const u = await take(db, "user", key, USER_LIMIT, USER_WINDOW);
  if (!u.ok) return { status: 429, body: { error: `Вы задали ${USER_LIMIT} вопросов. Следующий можно будет задать через ${human(u.wait)}.`, wait: u.wait } };
  const d = await take(db, "day", "all", DAY_LIMIT, 86400);
  if (!d.ok) { await refund(db, "user", key); return { status: 429, body: { error: `Общий лимит вопросов на сегодня исчерпан. Попробуйте через ${human(d.wait)}.`, wait: d.wait } }; }
  if (Math.random() < 0.02) sweep(db).catch(() => {});
  try {
    const { dropped, ...r } = await answer(db, llm, p.question, p.categories, p.strict, extra);
    if (dropped) console.warn("haqq: отброшено непроверенных утверждений:", dropped);
    return { status: 200, body: r };
  } catch (e) {
    // человеку вопрос возвращаем, общий счётчик нет: запрос к модели уже мог быть оплачен
    await refund(db, "user", key);
    const busy = (e as Error).name === "Busy";
    console.error("haqq:", (e as Error).message);
    return busy ? { status: 503, body: { error: "Haqq сейчас перегружен или исчерпал бесплатный лимит ответов на сегодня. Вопрос не засчитан, попробуйте позже." } } : { status: 502, body: { error: "Не получилось составить ответ. Вопрос не засчитан, попробуйте ещё раз." } };
  }
}
