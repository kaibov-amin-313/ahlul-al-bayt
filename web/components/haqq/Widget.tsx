"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Mark from "../Mark";
import { Answer } from "./Answer";
import { IDEAS } from "./Ask";
import { useHaqq } from "./useHaqq";

export default function Widget() {
  const path = usePathname();
  return path === "/haqq" ? null : <Panel key={path} />;
}
function Panel() {
  const [open, setOpen] = useState(false), [q, setQ] = useState(""), [clear, setClear] = useState(false);
  const { turns, busy, ask } = useHaqq();
  const btn = useRef<HTMLButtonElement>(null), input = useRef<HTMLInputElement>(null), was = useRef(false);
  const t = turns.at(-1);
  const close = () => setOpen(false);
  const send = async (x: string) => { if (busy || x.trim().length < 3) return; setQ(""); await ask(x); };
  useEffect(() => {
    if (open) input.current?.focus({ preventScroll: true });
    else if (was.current) btn.current?.focus({ preventScroll: true });
    was.current = open;
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  }, [open]);
  // пока видны кнопки первого экрана, кнопка Haqq прячется и не закрывает их
  useEffect(() => {
    const els = document.querySelectorAll(".hero .row");
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    const seen = new Set<Element>();
    const io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); setClear(seen.size > 0); });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <div className="hq-w" data-open={open || undefined} data-hide={(clear && !open) || undefined}>
      {open && <div className="hq-dim" aria-hidden="true" onClick={close} />}
      {open && (
        <section className="hq-panel" id="hq-panel" aria-label="Haqq">
          <div className="hq-bar">
            <Link className="hq-title" href="/haqq"><Mark kind="haqq" small />Haqq</Link>
            <button type="button" className="hq-x" aria-label="Закрыть" onClick={close}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
          </div>
          <div className="hq-scroll" data-lenis-prevent role="log" aria-live="polite" aria-busy={busy}>
            {!t && <div className="hq-hi"><p className="hq-hi-h">Спросите об исламе</p><p>Haqq отвечает только по первоисточникам. У каждой мысли есть место в тексте, которое можно открыть.</p>
              <ul className="hq-try">{IDEAS.map((x) => <li key={x}><button type="button" onClick={() => send(x)}>{x}</button></li>)}</ul></div>}
            {t && <><p className="hq-wq">{t.q}</p>{t.res?.demo && <p className="hq-demo">Пример. База ещё не подключена.</p>}{t.res && <Answer id={t.id} res={t.res} compact />}{t.err && <p role="alert">{t.err}</p>}{!t.res && !t.err && <p className="hq-wait">Ищем в источниках</p>}</>}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(q); }}>
            <label htmlFor="hq-wi" className="sr-only">Ваш вопрос</label>
            <input id="hq-wi" ref={input} value={q} maxLength={500} placeholder="Ваш вопрос" autoComplete="off" enterKeyHint="send" onChange={(e) => setQ(e.target.value)} />
            <button type="submit" disabled={busy} aria-label={busy ? "Ищем" : "Спросить"}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" /></svg></button>
          </form>
          <Link className="hq-full" href="/haqq">Открыть полную версию</Link>
        </section>
      )}
      <button ref={btn} type="button" className="hq-fab" aria-expanded={open} aria-controls="hq-panel" aria-label="Haqq" onClick={() => setOpen(true)}><Mark kind="haqq" small /><span>Haqq</span></button>
    </div>
  );
}
