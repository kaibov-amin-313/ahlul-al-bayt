"use client";
import { useEffect, useRef, useState } from "react";
import { setAim, setScene, setStep } from "@/lib/light";
import { getLenis } from "@/lib/lenis";
import { CATEGORIES } from "@/lib/haqq/types";
import Mark from "../Mark";
import { Answer } from "./Answer";
import { useHaqq } from "./useHaqq";

export const IDEAS = ["Что Коран говорит о терпении?", "Кто такие Ахль аль-Байт?", "Что сказано о родителях?", "Как описана справедливость?"];

export default function Ask({ cats }: { cats: string[] }) {
  const { turns, busy, ask, clear } = useHaqq();
  const [q, setQ] = useState(""), [cat, setCat] = useState(""), [strict, setStrict] = useState(true);
  const [on, setOn] = useState<{ t: number; n: number; c: number } | null>(null);
  const card = useRef<HTMLElement | null>(null), last = useRef<HTMLDivElement>(null), ta = useRef<HTMLTextAreaElement>(null);
  const shown = useRef(0);

  // свет: ждёт → ищет, зажигая лепестки один за другим → встаёт у источника, на который смотрит читатель
  useEffect(() => {
    let raf = 0, t0 = performance.now();
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (busy) setScene("think"); else if (!turns.length) setScene("ask");
    const run = (t: number) => {
      raf = requestAnimationFrame(run);
      if (busy) { setStep(calm ? 6 : ((t - t0) / 1000) * 2.4 % 13.2); return; }
      const el = card.current?.isConnected ? card.current : null;
      if (el && turns.length) { const r = el.getBoundingClientRect(); setAim(Math.max(-0.6, Math.min(0.6, 0.5 - (r.y + 46) / innerHeight)), (r.x + Math.min(r.width, 40) - innerWidth / 2) / innerHeight); }
    };
    raf = requestAnimationFrame(run);
    return () => cancelAnimationFrame(raf);
  }, [busy, turns.length]);

  useEffect(() => {
    const done = turns.filter((t) => t.res || t.err).length;
    if (done === shown.current) return;
    shown.current = done;
    const el = last.current?.querySelector<HTMLElement>(".hq-sources li") ?? null;
    card.current = el;
    if (done) setScene(el ? "lamp" : "ask");
    if (last.current) { const y = last.current.getBoundingClientRect().top + scrollY - 120, l = getLenis(); if (l) { l.resize(); l.scrollTo(y, { duration: 1.1 }); } else scrollTo(0, y); }
  }, [turns, busy]);

  async function send(text: string) {
    if (busy || text.trim().length < 3) { ta.current?.focus(); return; }
    setQ(""); setOn(null); card.current = null;
    await ask(text, cat ? [cat] : [], strict);
  }
  const empty = turns.length === 0;

  return (
    <section className="hq" data-empty={empty ? "" : undefined} aria-label="Haqq">
      {empty ? <div className="hq-hello"><h1><Mark kind="haqq" />Haqq</h1><p>Отвечает только по первоисточникам. У каждой мысли есть место в тексте, которое можно открыть и проверить.</p></div> : <h1 className="sr-only">Haqq</h1>}
      <div role="log" aria-live="polite" aria-busy={busy}>
        {turns.map((t, i) => (
          <article key={t.id} className="hq-turn" ref={i === turns.length - 1 ? last : undefined}>
            <h2>{t.q}</h2>
            {t.res?.demo && <p className="hq-demo">Пример. База ещё не подключена, поэтому на любой вопрос показан один и тот же образец.</p>}
            {t.res && <Answer id={t.id} res={t.res} active={on?.t === t.id ? on : null} onActive={(a, el) => { setOn(a && { t: t.id, ...a }); if (el) { card.current = el; if (!busy) setScene("lamp"); } }} />}
            {t.err && <div className="hq-err" role="alert"><p>{t.err}</p><button type="button" className="btn" onClick={() => send(t.q)}>Спросить снова</button></div>}
            {!t.res && !t.err && <p className="hq-wait">Ищем в источниках</p>}
          </article>
        ))}
      </div>
      <form className="hq-form" onSubmit={(e) => { e.preventDefault(); send(q); }}>
        <label htmlFor="hq-q" className="sr-only">Ваш вопрос</label>
        <textarea id="hq-q" ref={ta} value={q} rows={1} maxLength={500} placeholder={empty ? "Спросите об исламе" : "Ещё вопрос"} onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(q); } }} />
        <button type="submit" className="btn full" disabled={busy}>{busy ? "Ищем" : "Спросить"}</button>
      </form>
      <div className="hq-under">
        {empty
          ? <ul className="hq-ideas">{IDEAS.map((x) => <li key={x}><button type="button" onClick={() => send(x)}>{x}</button></li>)}</ul>
          : <button type="button" className="hq-clear" disabled={busy} onClick={() => { clear(); shown.current = 0; card.current = null; setScene("ask"); scrollTo(0, 0); ta.current?.focus(); }}>Очистить разговор</button>}
        {cats.length > 1 && <div role="group" aria-label="Где искать" className="hq-cats">{["", ...cats].map((c) => <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>{c ? CATEGORIES[c] : "Все источники"}</button>)}
          {(!cat || cat === "hadith") && cats.includes("hadith") && <button type="button" aria-pressed={strict} onClick={() => setStrict(!strict)} title="Хадисы только с оценкой «достоверный», «хороший» или «надёжный» хотя бы от одного учёного">Только достоверные хадисы</button>}</div>}
      </div>
      <p className="hq-note">Haqq пересказывает смысл арабского текста и может ошибиться в пересказе. Это не перевод и не фетва: по практическим вопросам обращайтесь к своему марджа.</p>
    </section>
  );
}
