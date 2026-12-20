"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Found, Hit } from "@/lib/bihar/search";

// Поиск по всем томам «Бихар аль-анвар»: запрос живёт в адресе (?q=), «Назад» из тома возвращает к результатам
const IDEAS = ["من كنت مولاه", "حديث الكساء", "العقل", "صلاة الليل", "الصبر"];

export default function BiharSearch() {
  const [q, setQ] = useState(""), [res, setRes] = useState<Found | null>(null), [hits, setHits] = useState<Hit[]>([]);
  const [state, setState] = useState<"idle" | "wait" | "fail">("idle"), [err, setErr] = useState("");
  const asked = useRef("");

  const run = async (text: string, from = 0) => {
    const t = text.trim();
    if (!t) return;
    asked.current = t; setState("wait"); setErr("");
    if (!from) { const u = new URLSearchParams(location.search); u.set("q", t); history.replaceState(history.state, "", `${location.pathname}?${u}#search`); }
    try {
      const r = await fetch(`/api/bihar/search?q=${encodeURIComponent(t)}&from=${from}`);
      const d = await r.json();
      if (asked.current !== t) return;
      if (!r.ok) { setErr(d.error ?? "Поиск не удался."); setState("fail"); return; }
      setRes(d); setHits(from ? (h) => [...h, ...d.hits] : d.hits); setState("idle");
    } catch { if (asked.current === t) { setErr("Нет соединения. Попробуйте ещё раз."); setState("fail"); } }
  };
  useEffect(() => { const p = new URLSearchParams(location.search).get("q"); if (p) { setQ(p); run(p); } }, []);

  return (
    <section id="search" className="bh-search" aria-labelledby="bh-s">
      <h2 id="bh-s">Поиск по всем томам</h2>
      <form role="search" onSubmit={(e) => { e.preventDefault(); run(q); }}>
        <label htmlFor="bh-q" className="sr-only">Слова по-арабски</label>
        <input id="bh-q" type="search" lang="ar" dir="rtl" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث في بحار الأنوار" autoComplete="off" />
        <button type="submit" className="btn full" disabled={state === "wait" || !q.trim()}>Найти</button>
      </form>
      <p className="bh-hint">Ищет по-арабски: все слова на одной странице, огласовки и хамза не важны. Например:{" "}
        {IDEAS.map((x, i) => <span key={x}>{i ? ", " : ""}<button type="button" lang="ar" onClick={() => { setQ(x); run(x); }}>{x}</button></span>)}
      </p>
      <div role="status" className="bh-status">
        {state === "wait" && !hits.length ? "Ищем…" : state === "fail" ? err : res && (res.total ? `Нашлось страниц: ${res.total}` : "Ничего не нашлось. Попробуйте другие слова или меньше слов.")}
      </div>
      {hits.length > 0 && (
        <ol className="bh-hits">
          {hits.map((h) => (
            <li key={`${h.v}-${h.p}`}>
              <Link href={`/library/bihar/${h.v}?p=${h.p}&q=${encodeURIComponent(asked.current)}`} prefetch={false}>
                <small>Том {h.v}, с. {h.p}</small>
                <span lang="ar">{h.pre}<mark>{h.hit}</mark>{h.post}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      {res?.more && <button type="button" className="btn bh-more" disabled={state === "wait"} onClick={() => run(asked.current, hits.length)}>{state === "wait" ? "Ищем…" : "Показать ещё"}</button>}
    </section>
  );
}
