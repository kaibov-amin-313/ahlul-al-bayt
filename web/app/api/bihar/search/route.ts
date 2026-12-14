import { searchBihar } from "@/lib/bihar/search";

// Поиск по «Бихар аль-анвар»: GET /api/bihar/search?q=слова&from=0[&v=том]
// Ответ одинаков для одинаковых запросов, поэтому его кэширует CDN Vercel.
export async function GET(req: Request) {
  const u = new URL(req.url), q = (u.searchParams.get("q") ?? "").trim();
  const from = Math.max(0, Math.min(5000, +(u.searchParams.get("from") ?? 0) || 0)), v = +(u.searchParams.get("v") ?? 0) || undefined;
  if (!q || q.length > 80) return Response.json({ error: "Введите от одного до нескольких слов по-арабски." }, { status: 400 });
  try {
    return Response.json(searchBihar(q, from, 30, v), { headers: { "cache-control": "public, s-maxage=604800, max-age=3600" } });
  } catch (e) {
    console.error("bihar search", e);
    return Response.json({ error: "Поиск сейчас не работает. Попробуйте позже." }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
