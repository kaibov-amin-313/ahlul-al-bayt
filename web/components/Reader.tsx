"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { getLenis } from "@/lib/lenis";
import type { Verse } from "@/lib/duas";

type Prefs = { size: number; tr: boolean; ru: boolean };
const DEF: Prefs = { size: 2, tr: true, ru: true };
const SIZES = [26, 31, 37, 44, 52];
const read = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? "null") ?? d; } catch { return d; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export default function Reader({ slug, verses, translated, note }: { slug: string; verses: Verse[]; translated: boolean; note: string }) {
  const [p, setP] = useState(DEF);
  const [on, setOn] = useState(0);
  const [resume, setResume] = useState(0);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const set = (x: Partial<Prefs>) => setP((o) => { const n = { ...o, ...x }; save("reader", n); return n; });

  const sections = useMemo(() => verses.map((v, i) => ({ i, name: v.section })).filter((s) => s.name), [verses]);
  const line = (v: Verse) => !v.section && !v.note;
  const total = verses.filter(line).length;
  const num = useMemo(() => { let n = 0; return verses.map((v) => (line(v) ? ++n : n)); }, [verses]);
  const part = [...sections].reverse().find((s) => s.i <= on);

  useEffect(() => { setP({ ...DEF, ...read("reader", DEF) }); setResume(read("at-" + slug, 0)); }, [slug]);

  // свет читателя: строка в середине экрана загорается
  useEffect(() => {
    const els = [...box.current!.querySelectorAll<HTMLElement>("[data-v]")];
    if (!els.length) return;
    let raf = 0, last = -1, timer = 0;
    const run = () => {
      raf = requestAnimationFrame(run);
      const line = innerHeight * 0.42;
      let lo = 0, hi = els.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (els[m].getBoundingClientRect().bottom < line) lo = m + 1; else hi = m; }
      const i = +els[lo].dataset.v!;
      if (i === last) return;
      last = i; setOn(i);
      clearTimeout(timer);
      if (scrollY > innerHeight) timer = window.setTimeout(() => save("at-" + slug, i), 400);
    };
    raf = requestAnimationFrame(run);
    return () => { cancelAnimationFrame(raf); clearTimeout(timer); };
  }, [slug]);

  const goTo = (i: number) => {
    const el = box.current!.querySelector<HTMLElement>(`[data-i="${i}"]`);
    if (!el) return;
    setOpen(false);
    const y = el.getBoundingClientRect().top + scrollY - innerHeight * (el.dataset.v ? 0.42 : 0.3) + (el.dataset.v ? 16 : 0), l = getLenis();
    if (l) { l.resize(); l.scrollTo(y, { duration: 1.4 }); } else scrollTo(0, y);
    el.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); bar.current?.querySelector<HTMLButtonElement>("[aria-expanded]")?.focus(); } };
    const out = (e: PointerEvent) => { if (!bar.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener("keydown", key); addEventListener("pointerdown", out);
    return () => { removeEventListener("keydown", key); removeEventListener("pointerdown", out); };
  }, [open]);

  return (
    <>
      {resume > 3 && <p className="resume"><button type="button" className="btn full" onClick={() => { goTo(resume); setResume(0); }}>Продолжить со строки {num[resume]}</button></p>}
      <div className="reader" ref={box} style={{ "--ar": `${SIZES[p.size]}px` } as React.CSSProperties}>
        {verses.map((v, i) => v.section
          ? <h2 key={i} data-i={i} tabIndex={-1}>{v.section}</h2>
          : v.note ? <p key={i} className="v-note">{v.note}</p>
          : <div key={i} className="verse" data-i={i} data-v={i} tabIndex={-1} data-on={i === on ? "" : undefined}>
              {v.ar && <p className="v-ar" lang="ar">{v.ar}</p>}
              {translated && p.tr && v.tr && <p className="v-tr">{v.tr}</p>}
              {translated && p.ru && v.ru && <p className="v-ru">{v.ru}</p>}
            </div>)}
      </div>
      <p className="note">{note}</p>

      <div className="rbar" ref={bar}>
        <div className="rbar-line" style={{ transform: `scaleX(${num[on] / total})` }} />
        {open && (
          <nav className="toc" aria-label="Части дуа"><ol data-lenis-prevent>
            <li><button type="button" onClick={() => goTo(0)}>Начало</button></li>
            {sections.map((s) => <li key={s.i}><button type="button" aria-current={part?.i === s.i ? "true" : undefined} onClick={() => goTo(s.i)}>{s.name}</button></li>)}
          </ol></nav>
        )}
        <button type="button" className="rbar-part" aria-expanded={open} onClick={() => setOpen(!open)}><span>{part?.name ?? "Начало"}</span><small>{num[on]} из {total}</small></button>
        <div className="rbar-set" role="group" aria-label="Настройки чтения">
          <button type="button" aria-label="Мельче арабский текст" disabled={p.size === 0} onClick={() => set({ size: p.size - 1 })}>А−</button>
          <button type="button" aria-label="Крупнее арабский текст" disabled={p.size === SIZES.length - 1} onClick={() => set({ size: p.size + 1 })}>А+</button>
          {translated && <>
            <button type="button" aria-pressed={p.tr} onClick={() => set({ tr: !p.tr })}><span className="wide">Транскрипция</span><span className="thin" aria-hidden="true">Транскр.</span></button>
            <button type="button" aria-pressed={p.ru} onClick={() => set({ ru: !p.ru })}>Перевод</button>
          </>}
        </div>
      </div>
    </>
  );
}
