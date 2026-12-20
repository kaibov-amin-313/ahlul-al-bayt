import { neon } from "@neondatabase/serverless";
import { haqqMode } from "@/lib/haqq/config";
import { demo } from "@/lib/haqq/demo";
import { cfKey } from "@/lib/haqq/embed";
import { haqqLlm, neuronBudget } from "@/lib/haqq/llm";
import { handle, parse } from "@/lib/haqq/handle";
import { biharPassages } from "@/lib/bihar/haqq";

export const maxDuration = 60;
const json = (status: number, body: unknown) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

export async function POST(req: Request) {
  const mode = haqqMode();
  if (mode === "off") return json(404, { error: "Раздел ещё не открыт." });
  // только со страниц этого сайта
  const origin = req.headers.get("origin"), host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let same = false;
  try { same = !!origin && new URL(origin).host === host; } catch {}
  if (!same) return json(403, { error: "Запрос отклонён." });
  const text = await req.text();
  if (text.length > 4000) return json(413, { error: "Слишком большой запрос." });
  let body: unknown;
  try { body = JSON.parse(text); } catch { return json(400, { error: "Не удалось прочитать вопрос." }); }
  if (mode === "demo") {
    const p = parse(body);
    return typeof p === "string" ? json(400, { error: p }) : (await new Promise((r) => setTimeout(r, 2600)), json(200, demo(p.question)));
  }
  const sql = neon(process.env.DATABASE_URL!);
  // x-real-ip ставит сам Vercel, посетитель его подменить не может
  const ip = req.headers.get("x-real-ip") ?? "unknown";
  try {
    // Настройки базы через пул соединений Neon до сессии не доходят, поэтому ставим их в той же транзакции, что и запрос.
    // С ними поиск с фильтром (разделы, «только достоверные») добирает кандидатов из индекса HNSW, а не теряет их.
    const db = async (t: string, p?: unknown[]) =>
      (await sql.transaction([sql`SET LOCAL hnsw.iterative_scan = relaxed_order`, sql.query(t, p ?? [])]))[1] as Record<string, unknown>[];
    const r = await handle(db, haqqLlm(cfKey()!, process.env.GEMINI_API_KEY, process.env, neuronBudget(db)), body, ip, process.env.HAQQ_SECRET!, biharPassages);
    return json(r.status, r.body);
  } catch (e) { console.error("haqq db:", (e as Error).message); return json(503, { error: "База сейчас недоступна. Попробуйте позже." }); }
}
