import { createHmac } from "node:crypto";
import type { Db } from "./types.ts";

export const ipKey = (ip: string, secret: string) => createHmac("sha256", secret).update(ip).digest("hex").slice(0, 32);

// Проверка и списание одним запросом: параллельные вопросы не обойдут лимит
export async function take(db: Db, scope: string, key: string, limit: number, seconds: number): Promise<{ ok: true } | { ok: false; wait: number }> {
  const got = await db(
    `INSERT INTO haqq_usage AS u (scope, key, window_start, count) VALUES ($1, $2, now(), 1)
     ON CONFLICT (scope, key) DO UPDATE SET
       count = CASE WHEN u.window_start < now() - make_interval(secs => $4) THEN 1 ELSE u.count + 1 END,
       window_start = CASE WHEN u.window_start < now() - make_interval(secs => $4) THEN now() ELSE u.window_start END
     WHERE u.window_start < now() - make_interval(secs => $4) OR u.count < $3
     RETURNING count`, [scope, key, limit, seconds]);
  if (got.length) return { ok: true };
  const [r] = await db(`SELECT greatest(1, ceil(extract(epoch FROM window_start + make_interval(secs => $3) - now())))::int AS wait FROM haqq_usage WHERE scope = $1 AND key = $2`, [scope, key, seconds]);
  return { ok: false, wait: Number(r?.wait ?? seconds) };
}
export const refund = (db: Db, scope: string, key: string) => db(`UPDATE haqq_usage SET count = greatest(count - 1, 0) WHERE scope = $1 AND key = $2`, [scope, key]);
export const sweep = (db: Db) => db(`DELETE FROM haqq_usage WHERE window_start < now() - interval '2 days'`);
