// live — всё подключено и включено (Gemini по желанию: без него отвечают модели Cloudflare); demo — только локальный предпросмотр; off — посетитель раздела не видит
export function haqqMode(): "live" | "demo" | "off" {
  const e = process.env;
  if (e.HAQQ === "1" && e.DATABASE_URL && e.CF_ACCOUNT_ID && e.CF_API_TOKEN && (e.HAQQ_SECRET?.length ?? 0) >= 16) return "live";
  return e.NODE_ENV === "development" ? "demo" : "off";
}
export const USER_LIMIT = 10, USER_WINDOW = 6 * 3600, DAY_LIMIT = Number(process.env.HAQQ_DAY_LIMIT) || 200;
