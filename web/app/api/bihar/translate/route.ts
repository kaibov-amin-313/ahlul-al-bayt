import { neon } from "@neondatabase/serverless";
import { haqqMode } from "@/lib/haqq/config";
import { cfKey } from "@/lib/haqq/embed";
import { chain, generators, modelList, neuronBudget } from "@/lib/haqq/llm";
import { getVol } from "@/lib/bihar/info";
import { volPages } from "@/lib/bihar/search";
import { cachedTr, handleTr, TR_MODELS } from "@/lib/bihar/translate";
import type { Db } from "@/lib/haqq/types";

export const maxDuration = 60;
const json = (status: number, body: unknown, cache = "no-store") => Response.json(body, { status, headers: { "cache-control": cache } });
const page = (v: number, p: number) => (getVol(v) ? volPages(v).find((x) => x.p === p)?.b ?? null : null);
const nums = (v: unknown, p: unknown) => { const a = Number(v), b = Number(p); return Number.isInteger(a) && Number.isInteger(b) && a > 0 && b > 0 ? [a, b] : null; };
const database = (): Db => { const sql = neon(process.env.DATABASE_URL!); return (t, p) => sql.query(t, p ?? []) as Promise<Record<string, unknown>[]>; };

// готовый перевод: без модели и без лимитов
export async function GET(req: Request) {
  if (haqqMode() !== "live") return json(404, { error: "Перевод пока не подключён." });
  const u = new URL(req.url), n = nums(u.searchParams.get("v"), u.searchParams.get("p"));
  if (!n) return json(400, { error: "Неверный адрес страницы." });
  try {
    const ru = await cachedTr(database(), n[0], n[1]);
    return ru ? json(200, { ru }, "public, s-maxage=86400, max-age=3600") : json(404, { ru: null });
  } catch (e) { console.error("bihar tr db:", (e as Error).message); return json(503, { error: "База сейчас недоступна." }); }
}

export async function POST(req: Request) {
  if (haqqMode() !== "live") return json(503, { error: "Перевод пока не подключён." });
  const origin = req.headers.get("origin"), host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let same = false;
  try { same = !!origin && new URL(origin).host === host; } catch {}
  if (!same) return json(403, { error: "Запрос отклонён." });
  const body = await req.json().catch(() => null) as { v?: unknown; p?: unknown } | null;
  const n = nums(body?.v, body?.p);
  if (!n) return json(400, { error: "Неверный адрес страницы." });
  try {
    const db = database(), env = process.env;
    const gen = chain(modelList(env.BIHAR_TR_MODELS || TR_MODELS), generators(cfKey()!, env.GEMINI_API_KEY, neuronBudget(db)), 12000, "low", 52000, 35000);
    const r = await handleTr(db, gen, n[0], n[1], page(n[0], n[1]), req.headers.get("x-real-ip") ?? "unknown", env.HAQQ_SECRET!);
    return json(r.status, r.body);
  } catch (e) { console.error("bihar tr db:", (e as Error).message); return json(503, { error: "База сейчас недоступна. Попробуйте позже." }); }
}
