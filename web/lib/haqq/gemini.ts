import { Busy, type Llm } from "./types.ts";
// Имя модели можно сменить через окружение, не трогая код.
// temperature/topP/topK у этих моделей отменены, поэтому их здесь нет.
const API = "https://generativelanguage.googleapis.com/v1beta/models/";
const GEN_MODEL = process.env.GEMINI_MODEL || "gemini-3.6-flash";

async function call(path: string, body: unknown, key: string, ms: number) {
  const r = await fetch(API + path, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
  if (r.status === 429 || r.status === 503) { const e = new Busy("gemini " + r.status); e.name = "Busy"; throw e; }
  if (!r.ok) throw new Error(`gemini ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
// Gemini пишет ответ; векторы для поиска считает другая модель (embed.ts) — её передаём сюда
export const gemini = (key: string, embed: Llm["embed"]): Llm => ({
  embed,
  async json(system, user, schema, maxOutputTokens) {
    const d = await call(GEN_MODEL + ":generateContent", {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: { responseMimeType: "application/json", responseJsonSchema: schema, maxOutputTokens },
    }, key, 40000);
    const c = d.candidates?.[0];
    const text = (c?.content?.parts ?? []).filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text ?? "").join("");
    if (!text) throw new Error("gemini empty: " + (c?.finishReason ?? d.promptFeedback?.blockReason ?? "?"));
    return JSON.parse(text);
  },
});
