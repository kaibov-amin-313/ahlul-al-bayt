"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Result } from "@/lib/haqq/types";
export type Turn = { id: number; q: string; res?: Result; err?: string };
const KEY = "haqq";
const load = (): Turn[] => { try { const t = JSON.parse(sessionStorage.getItem(KEY) ?? "[]"); return Array.isArray(t) ? t : []; } catch { return []; } };
const save = (t: Turn[]) => { try { sessionStorage.setItem(KEY, JSON.stringify(t.filter((x) => x.res).slice(-20))); } catch {} };

// Одно ядро на страницу и виджет. Разговор живёт только в этой вкладке.
export function useHaqq() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const ctl = useRef<AbortController | null>(null);
  useEffect(() => { setTurns(load()); return () => ctl.current?.abort(); }, []);
  const ask = useCallback(async (question: string, categories: string[] = [], strict = true) => {
    const q = question.trim();
    if (q.length < 3 || ctl.current) return false;
    const c = (ctl.current = new AbortController()), id = Date.now();
    setBusy(true); setTurns((t) => [...t, { id, q }]);
    const put = (x: Partial<Turn>) => setTurns((t) => { const n = t.map((y) => (y.id === id ? { ...y, ...x } : y)); save(n); return n; });
    try {
      const r = await fetch("/api/haqq", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: q, categories, strict }), signal: c.signal });
      const d = await r.json().catch(() => null);
      if (r.ok && d?.status) put({ res: d }); else put({ err: d?.error ?? "Сервер ответил ошибкой. Попробуйте ещё раз." });
    } catch { if (!c.signal.aborted) put({ err: navigator.onLine ? "Не удалось связаться с сервером. Попробуйте ещё раз." : "Нет соединения с интернетом." }); }
    finally { ctl.current = null; setBusy(false); }
    return true;
  }, []);
  const clear = useCallback(() => { setTurns([]); save([]); }, []);
  return { turns, busy, ask, clear };
}
