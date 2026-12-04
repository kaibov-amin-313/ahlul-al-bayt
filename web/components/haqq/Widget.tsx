"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Mark from "../Mark";
import { Answer } from "./Answer";
import { useHaqq } from "./useHaqq";

export default function Widget() {
  const path = usePathname();
  return path === "/haqq" ? null : <Panel key={path} />;
}
function Panel() {
  const [open, setOpen] = useState(false), [q, setQ] = useState("");
  const { turns, busy, ask } = useHaqq();
  const box = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null), input = useRef<HTMLInputElement>(null);
  const t = turns.at(-1);
  useEffect(() => { if (open) input.current?.focus({ preventScroll: true }); }, [open]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  }, [open]);
  return (
    <div className="hq-w" ref={box}>
      {open && (
        <section className="hq-panel" id="hq-panel" aria-label="Haqq">
          <div className="hq-scroll" data-lenis-prevent role="log" aria-live="polite" aria-busy={busy}>
            {!t && <p>Спросите об исламе. Haqq ответит по первоисточникам.</p>}
            {t && <><p className="hq-wq">{t.q}</p>{t.res?.demo && <p className="hq-demo">Пример. База ещё не подключена.</p>}{t.res && <Answer id={t.id} res={t.res} compact />}{t.err && <p role="alert">{t.err}</p>}{!t.res && !t.err && <p className="hq-wait">Ищем в источниках</p>}</>}
          </div>
          <form onSubmit={async (e) => { e.preventDefault(); if (busy || q.trim().length < 3) return; const x = q; setQ(""); await ask(x); }}>
            <label htmlFor="hq-wi" className="sr-only">Ваш вопрос</label>
            <input id="hq-wi" ref={input} value={q} maxLength={500} placeholder="Ваш вопрос" autoComplete="off" onChange={(e) => setQ(e.target.value)} />
            <button type="submit" disabled={busy}>{busy ? "Ищем" : "Спросить"}</button>
          </form>
          <Link className="hq-full" href="/haqq">Открыть полную версию</Link>
        </section>
      )}
      <button ref={btn} type="button" className="hq-fab" aria-expanded={open} aria-controls="hq-panel" onClick={() => setOpen(!open)}>{open ? "Закрыть" : <><Mark kind="haqq" small />Haqq</>}</button>
    </div>
  );
}
