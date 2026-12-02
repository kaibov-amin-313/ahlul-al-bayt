import { Busy, type Llm } from "./types.ts";
// Имена моделей можно сменить через окружение, не трогая код.
// temperature/topP/topK у этих моделей отменены, поэтому их здесь нет.
const API = "https://generativelanguage.googleapis.com/v1beta/models/";
export const EMBED_MODEL = process.env.GEMINI_EMBED_MODEL || "gemini-embedding-2";
const GEN_MODEL = process.env.GEMINI_MODEL || "gemini-3.6-flash";

async function call(path: string, body: unknown, key: string, ms: number) {
  const r = await fetch(API + path, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
  if (r.status === 429 || r.status === 503) { const e = new Busy("gemini " + r.status); e.name = "Busy"; throw e; }
  if (!r.ok) throw new Error(`gemini ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
// У gemini-embedding-2 задача задаётся префиксом в самом тексте
export async function embedText(text: string, key: string): Promise<number[]> {
  const d = await call(EMBED_MODEL + ":embedContent", { model: "models/" + EMBED_MODEL, content: { parts: [{ text }] }, output_dimensionality: 768 }, key, 15000);
  const v = d.embedding?.values as number[] | undefined;
  if (v?.length !== 768) throw new Error("embedding size " + v?.length);
  const n = Math.hypot(...v) || 1;
  return v.map((x) => x / n);
}
// Пакет до 100 текстов за один запрос; если модель пакеты не принимает — по одному
export async function embedTexts(texts: string[], key: string): Promise<number[][]> {
  try {
    const d = await call(EMBED_MODEL + ":batchEmbedContents", { requests: texts.map((text) => ({ model: "models/" + EMBED_MODEL, content: { parts: [{ text }] }, output_dimensionality: 768 })) }, key, 60000);
    const all = (d.embeddings ?? []) as { values?: number[] }[];
    if (all.length !== texts.length || all.some((e) => e.values?.length !== 768)) throw new Error("batch size");
    return all.map((e) => { const n = Math.hypot(...e.values!) || 1; return e.values!.map((x) => x / n); });
  } catch (e) {
    if ((e as Error).name === "Busy") throw e;
    const out: number[][] = [];
    for (const t of texts) out.push(await embedText(t, key));
    return out;
  }
}
export const asQuery = (q: string) => `task: question answering | query: ${q}`;
export const asDoc = (title: string, text: string) => `title: ${title} | text: ${text}`;

export const gemini = (key: string): Llm => ({
  embed: (q) => embedText(asQuery(q), key),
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
