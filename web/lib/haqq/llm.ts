import { embedQuery, type CfKey } from "./embed.ts";
import { Busy, type Db, type Llm } from "./types.ts";

// Ответ пишет первая свободная модель из списка. У бесплатных тарифов маленькие суточные лимиты
// (у gemini-3.6-flash — 20 запросов на проект), а модели Gemini бывают перегружены (503), поэтому идём по цепочке.
// Порядок — по качеству ответов на наших отрывках. Списки можно сменить через окружение, не трогая код.
export const ANSWER_MODELS = "gemini-3.6-flash,gemini-3.8-flash,gemini-3.7-flash,gemini-3.1-flash-lite,@cf/openai/gpt-oss-120b,gemini-3.5-flash-lite";
// Подбор арабских слов для поиска: быстрая лёгкая Gemini, при её перегрузке — модель Cloudflare
export const PLAN_MODELS = "gemini-3.1-flash-lite,@cf/openai/gpt-oss-120b";

type Think = "minimal" | "low";
type Gen = (system: string, user: string, schema: object, max: number, think: Think, ms: number) => Promise<unknown>;
// Модель не ответила по причине, которая продлится какое-то время: до until её не трогаем
export class Skip extends Error { until: number; constructor(msg: string, until: number) { super(msg); this.name = "Skip"; this.until = until; } }

// Ближайшая полночь в часовом поясе: суточные лимиты Gemini сбрасываются по тихоокеанскому времени, Cloudflare — по UTC
export function nextMidnight(timeZone: string, now = Date.now()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", hour: "numeric", minute: "numeric", second: "numeric" }).formatToParts(now).map((x) => [x.type, Number(x.value)]));
  return now + ((24 - p.hour) * 3600 - p.minute * 60 - p.second) * 1000;
}
const json = (s: string) => JSON.parse(s.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));

const gemini = (key: string, model: string): Gen => async (system, user, schema, max, think, ms) => {
  // Не все модели умеют отвечать совсем без размышлений; тогда размышляют немного, и на это нужен запас токенов
  const level = think === "minimal" && !/lite|3\.6-flash/.test(model) ? "low" : think;
  const maxOutputTokens = level === think ? max : max + 1000;
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, signal: AbortSignal.timeout(ms),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: { responseMimeType: "application/json", responseJsonSchema: schema, maxOutputTokens, thinkingConfig: { thinkingLevel: level } },
    }),
  });
  if (r.status === 429) {
    const t = await r.text();
    throw new Skip(`${model} 429`, /PerDay/.test(t) ? nextMidnight("America/Los_Angeles") : Date.now() + 60000);
  }
  if (r.status === 503) throw new Skip(`${model} 503`, Date.now() + 30000);
  if (r.status === 404) throw new Skip(`${model} 404`, Date.now() + 86400000);
  if (!r.ok) throw new Error(`${model} ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const d = await r.json(), c = d.candidates?.[0];
  // без этой проверки обрезанный ответ падал бы невнятной ошибкой разбора JSON
  if (c?.finishReason === "MAX_TOKENS") throw new Error(`${model}: ответ не уместился в ${maxOutputTokens} токенов`);
  const text = (c?.content?.parts ?? []).filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text ?? "").join("");
  if (!text) throw new Error(`${model} empty: ${c?.finishReason ?? d.promptFeedback?.blockReason ?? "?"}`);
  return json(text);
};

// Бесплатные 10 000 нейронов Cloudflare в сутки общие для ответов и векторов вопросов. Без векторов Haqq не работает вовсе,
// поэтому ответы через Cloudflare останавливаем заранее, оставляя запас на векторы (один вектор — доли нейрона).
export type Budget = { left(): Promise<boolean>; spend(n: number): Promise<void> };
export function neuronBudget(db: Db, limit = Number(process.env.HAQQ_CF_NEURONS) || 8000): Budget {
  const day = () => new Date().toISOString().slice(0, 10);
  return {
    left: async () => Number((await db(`SELECT count FROM haqq_usage WHERE scope = 'neurons' AND key = $1`, [day()]))[0]?.count ?? 0) < limit,
    spend: async (n) => { await db(`INSERT INTO haqq_usage (scope, key, window_start, count) VALUES ('neurons', $1, now(), $2) ON CONFLICT (scope, key) DO UPDATE SET count = haqq_usage.count + $2`, [day(), Math.ceil(n)]); },
  };
}

const cloudflare = (key: CfKey, model: string, budget?: Budget): Gen => async (system, user, schema, max, _think, ms) => {
  if (budget && !(await budget.left())) throw new Skip(`${model}: суточный запас нейронов на ответы израсходован`, nextMidnight("UTC"));
  const oss = /gpt-oss/.test(model);
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${key.account}/ai/run/${model}`, {
    method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${key.token}` }, signal: AbortSignal.timeout(ms),
    body: JSON.stringify({
      messages: [{ role: "system", content: system }, { role: "user", content: user }],
      // у gpt-oss размышления входят в max_tokens: без запаса до ответа дело не доходит
      max_tokens: oss ? max + 2000 : max, ...(oss ? { reasoning: { effort: "low" } } : {}),
      response_format: { type: "json_schema", json_schema: schema },
    }),
  });
  const j = await r.json().catch(() => null);
  const msg = JSON.stringify(j?.errors ?? "").slice(0, 300);
  // бесплатные 10 000 нейронов в сутки общие с векторами; сбрасываются в 00:00 UTC
  if (r.status === 429 || /daily|neuron|quota/i.test(msg)) throw new Skip(`${model} лимит`, nextMidnight("UTC"));
  if (r.status === 503 || /capacity/i.test(msg)) throw new Skip(`${model} 503`, Date.now() + 30000);
  if (r.status === 403) throw new Skip(`${model} 403`, Date.now() + 86400000);
  if (!r.ok || j?.success === false) throw new Error(`${model} ${r.status}: ${msg}`);
  const res = j?.result ?? j, out = res?.choices?.[0]?.message?.content ?? res?.response;
  // Cloudflare сам сообщает, сколько нейронов ушло; если не сообщил — считаем по худшему случаю
  await budget?.spend(Number(res?.usage?.neurons) || 400).catch(() => {});
  if (out && typeof out === "object") return out;
  if (typeof out !== "string" || !out.trim()) throw new Error(`${model}: пустой ответ`);
  return json(out);
};

// Какие модели сейчас отдыхают. Живёт в памяти экземпляра функции: после холодного старта лимит узнаём заново, это быстро (ответ 429 приходит сразу)
const cool = new Map<string, number>();

// budget — время на всю цепочку, perTry — на одну модель: зависшая модель не должна съесть время запасных
export function chain(names: string[], gen: (name: string) => Gen | null, max: number, think: Think, budget: number, perTry = budget) {
  return async (system: string, user: string, schema: object) => {
    const end = Date.now() + budget; let last: Error | undefined;
    for (const name of names) {
      const g = gen(name), left = end - Date.now();
      if (!g || (cool.get(name) ?? 0) > Date.now()) continue;
      if (left < 3000) break;
      try { return await g(system, user, schema, max, think, Math.min(left, perTry)); } catch (e) {
        last = e as Error;
        if (e instanceof Skip) cool.set(name, e.until);
        else if (last.name === "TimeoutError") cool.set(name, Date.now() + 30000);
        console.warn("haqq:", name, last.message);
      }
    }
    const b = new Busy("нет свободной модели" + (last ? ": " + last.message : "")); b.name = "Busy"; throw b;
  };
}
export const resetCool = () => cool.clear();

const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

// По имени модели — функция вызова: «@cf/…» идут в Cloudflare, остальные в Gemini (если есть ключ)
export const generators = (cf: CfKey, geminiKey?: string, budget?: Budget) => (name: string): Gen | null =>
  name.startsWith("@cf/") ? cloudflare(cf, name, budget) : geminiKey ? gemini(geminiKey, name) : null;
export const modelList = list;

export function haqqLlm(cf: CfKey, geminiKey?: string, env = process.env, budget?: Budget): Llm {
  const gen = generators(cf, geminiKey, budget);
  return {
    embed: (q) => embedQuery(q, cf),
    // на подбор слов — несколько секунд: без них поиск всё равно работает по смыслу
    plan: chain(list(env.HAQQ_PLAN_MODELS || PLAN_MODELS), gen, 400, "minimal", 12000, 8000),
    // функция на Vercel живёт до 60 с: оставляем запас на векторы и поиск
    answer: chain(list(env.HAQQ_ANSWER_MODELS || ANSWER_MODELS), gen, 8000, "low", 40000, 25000),
  };
}
