import { Busy } from "./types.ts";
// Векторы для смыслового поиска: EmbeddingGemma 2 (Google, Apache 2.0) на Cloudflare Workers AI.
// Бесплатно 10 000 нейронов в сутки, модель тратит ~154 нейрона на 1 млн токенов; Cloudflare тексты не хранит.
// Корпус и вопросы обязаны считаться одной моделью, иначе векторы несравнимы.
export const EMBED_MODEL = process.env.HAQQ_EMBED_MODEL || "@cf/google/embeddinggemma-2";
export const DIM = 768;
export type CfKey = { account: string; token: string };
export const cfKey = (env = process.env): CfKey | null => (env.CF_ACCOUNT_ID && env.CF_API_TOKEN ? { account: env.CF_ACCOUNT_ID, token: env.CF_API_TOKEN } : null);

// Подсказки задачи из карточки модели: вопрос и документ размечаются по-разному
export const asQuery = (q: string) => `task: question answering | query: ${q}`;
export const asDoc = (title: string, text: string) => `title: ${title} | text: ${text}`;

const unit = (v: number[]) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n); };

export async function embedTexts(texts: string[], key: CfKey, ms = 60000): Promise<number[][]> {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${key.account}/ai/run/${EMBED_MODEL}`, {
    method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${key.token}` },
    body: JSON.stringify({ input: texts, dimensions: DIM }), signal: AbortSignal.timeout(ms),
  });
  // 429 — минутный лимит или кончилась дневная бесплатная квота (сбрасывается в 00:00 UTC): это «подождите», а не ошибка
  if (r.status === 429 || r.status === 503) { const e = new Busy("cloudflare " + r.status); e.name = "Busy"; throw e; }
  const j = await r.json().catch(() => null);
  if (!r.ok || j?.success === false) {
    const msg = JSON.stringify(j?.errors ?? j ?? r.status).slice(0, 300);
    if (/daily|neuron|quota|rate limit|capacity/i.test(msg)) { const e = new Busy("cloudflare: " + msg); e.name = "Busy"; throw e; }
    throw new Error(`cloudflare ${r.status}: ${msg}`);
  }
  const d = j?.result ?? j;
  const vs = ((d?.data ?? []) as (number[] | { embedding: number[] })[]).map((x) => (Array.isArray(x) ? x : x.embedding));
  if (vs.length !== texts.length || vs.some((v) => v?.length !== DIM)) throw new Error(`cloudflare: ждали ${texts.length}×${DIM}, пришло ${vs.length}×${vs[0]?.length}`);
  return vs.map(unit);
}
export const embedQuery = async (q: string, key: CfKey) => (await embedTexts([asQuery(q)], key, 15000))[0];
// Слишком большой пакет делим пополам, пока не пройдёт; «подождите» (Busy) отдаём наверх как есть
export async function embedMany(texts: string[], key: CfKey): Promise<number[][]> {
  try { return await embedTexts(texts, key); } catch (e) {
    if ((e as Error).name === "Busy" || texts.length === 1) throw e;
    const h = texts.length >> 1;
    return [...await embedMany(texts.slice(0, h), key), ...await embedMany(texts.slice(h), key)];
  }
}
