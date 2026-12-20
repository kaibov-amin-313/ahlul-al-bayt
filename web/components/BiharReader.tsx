"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { marks } from "@/lib/bihar/query";
import type { TocItem } from "@/lib/bihar/info";
import { getLenis } from "@/lib/lenis";

// Читалка тома «Бихар аль-анвар»: страница печатного издания за раз, номер страницы в адресе (?p=45),
// найденные слова подсвечены (?q=…). Текст тома — /bihar/v023.json (~1 МБ, собирается при сборке сайта).
type Block = string | { h: string; l: number };
type Page = { p: number; b: Block[] };
// машинный перевод страницы: готовый, ещё нет, грузится/переводится или ошибка
type Tr = { ru: (string | null)[] } | { state: "none" | "load" | "wait" } | { error: string; again?: boolean };
const SIZES = [24, 28, 33, 39, 46];
const pad = (v: number) => String(v).padStart(3, "0");
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} };

function Lit({ text, q }: { text: string; q: string }) {
  const m = useMemo(() => (q ? marks(text, q) : []), [text, q]);
  if (!m.length) return <>{text}</>;
  const out: React.ReactNode[] = []; let at = 0;
  m.forEach(([a, b], i) => { out.push(text.slice(at, a), <mark key={i}>{text.slice(a, b)}</mark>); at = b; });
  out.push(text.slice(at));
  return <>{out}</>;
}

export default function BiharReader({ v, first, last, toc, prev, next }: { v: number; first: number; last: number; toc: TocItem[]; prev?: number; next?: number }) {
  const [pages, setPages] = useState<Page[] | null>(null), [fail, setFail] = useState(false), [tries, setTries] = useState(0);
  const [cur, setCur] = useState(first), [q, setQ] = useState(""), [size, setSize] = useState(1), [open, setOpen] = useState(false);
  const [trOn, setTrOn] = useState(false), [tr, setTr] = useState<Record<number, Tr>>({});
  const box = useRef<HTMLElement>(null), bar = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const u = new URLSearchParams(location.search);
    const raw = u.get("p"), p = raw === "last" ? last : +(raw ?? get("bihar-" + v) ?? first) || first;
    setCur(Math.min(last, Math.max(first, p))); setQ(u.get("q") ?? ""); setSize(+(get("bihar-size") ?? 1) || 1); setTrOn(get("bihar-tr") === "1");
  }, [v, first, last]);
  useEffect(() => {
    let dead = false; setFail(false);
    fetch(`/bihar/v${pad(v)}.json`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((d) => { if (!dead) setPages(d.pages); }).catch(() => { if (!dead) setFail(true); });
    return () => { dead = true; };
  }, [v, tries]);

  const at = useMemo(() => (pages ? Math.max(0, pages.findIndex((x) => x.p >= cur)) : 0), [pages, cur]);
  const page = pages?.[at];
  const go = useCallback((p: number, scroll = true) => {
    if (!pages) return;
    const i = pages.findIndex((x) => x.p >= p), pg = pages[i < 0 ? pages.length - 1 : i];
    setCur(pg.p); setOpen(false); put("bihar-" + v, String(pg.p));
    const u = new URLSearchParams(location.search); u.set("p", String(pg.p));
    history.replaceState(history.state, "", `${location.pathname}?${u}`);
    if (scroll && box.current) {
      const y = box.current.getBoundingClientRect().top + scrollY - 80, l = getLenis();
      if (l) { l.resize(); l.scrollTo(y, { immediate: true, force: true }); } else scrollTo(0, y);
    }
  }, [pages, v]);
  const step = useCallback((d: number) => { if (pages) { const i = at + d; if (i >= 0 && i < pages.length) go(pages[i].p); } }, [pages, at, go]);

  useEffect(() => { if (input.current) input.current.value = String(page?.p ?? cur); }, [page, cur]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).matches("input,textarea,select") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1);
      if (e.key === "Escape" && open) { setOpen(false); bar.current?.querySelector<HTMLButtonElement>("[aria-expanded]")?.focus(); }
    };
    const out = (e: PointerEvent) => { if (open && !bar.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener("keydown", key); addEventListener("pointerdown", out);
    return () => { removeEventListener("keydown", key); removeEventListener("pointerdown", out); };
  }, [step, open]);

  // готовый перевод берём сам, переводить новую страницу — только по кнопке: запас переводов в день небольшой
  const pn = page?.p;
  useEffect(() => {
    if (!trOn || pn == null || tr[pn]) return;
    setTr((t) => ({ ...t, [pn]: { state: "load" } }));
    fetch(`/api/bihar/translate?v=${v}&p=${pn}`).then(async (r) => {
      const d = await r.json().catch(() => ({}));
      setTr((t) => ({ ...t, [pn]: r.ok && d.ru ? { ru: d.ru } : r.status === 404 && "ru" in d ? { state: "none" } : { error: d.error ?? "Перевод сейчас недоступен.", again: true } }));
    }).catch(() => setTr((t) => ({ ...t, [pn]: { error: "Нет соединения.", again: true } })));
  }, [trOn, pn, v, tr]);
  const translate = async (p: number) => {
    setTr((t) => ({ ...t, [p]: { state: "wait" } }));
    try {
      const r = await fetch("/api/bihar/translate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ v, p }) });
      const d = await r.json().catch(() => ({}));
      setTr((t) => ({ ...t, [p]: r.ok && d.ru ? { ru: d.ru } : { error: d.error ?? "Перевод не получился.", again: r.status !== 429 } }));
    } catch { setTr((t) => ({ ...t, [p]: { error: "Нет соединения.", again: true } })); }
  };
  const toggleTr = () => { setTrOn(!trOn); put("bihar-tr", trOn ? "0" : "1"); };
  const cur_tr = pn != null && trOn ? tr[pn] : undefined, ru = cur_tr && "ru" in cur_tr ? cur_tr.ru : null;

  const part = [...toc].reverse().find((t) => t.p <= (page?.p ?? cur));
  const cite = `«Бихар аль-анвар», т. ${v}, с. ${page?.p ?? cur}`;

  return (
    <>
      <article ref={box} className="bh-page" aria-live="polite" style={{ "--ar": `${SIZES[size]}px` } as React.CSSProperties}>
        {fail ? (
          <div className="pdf-state" role="status"><p>Не удалось загрузить том. Проверьте соединение.</p><button type="button" className="btn full" onClick={() => setTries(tries + 1)}>Попробовать снова</button></div>
        ) : !page ? (
          <div className="pdf-state" role="status"><p>Открываем том {v}…</p></div>
        ) : (
          <>
            <p className="bh-num"><span lang="ar">ج {v} · ص {page.p}</span>
              <button type="button" className="bh-trbtn" aria-pressed={trOn} onClick={toggleTr}>Перевод на русский</button>
              <span>Том {v}, страница {page.p}</span></p>
            {trOn && cur_tr && (ru
              ? <p className="bh-mt" role="note">Машинный перевод — может содержать неточности, особенно в именах и терминах. Опирайтесь на арабский текст.</p>
              : <div className="bh-trbox" role="status">
                  {"state" in cur_tr && cur_tr.state === "load" && <p>Проверяем, есть ли перевод этой страницы…</p>}
                  {"state" in cur_tr && cur_tr.state === "none" && <><p>Эту страницу ещё никто не переводил. Перевод делает нейросеть — это займёт до минуты, и дальше он будет открываться сразу у всех.</p><button type="button" className="btn" onClick={() => translate(page.p)}>Перевести страницу</button></>}
                  {"state" in cur_tr && cur_tr.state === "wait" && <p className="bh-wait">Переводим страницу… обычно это 20–40 секунд.</p>}
                  {"error" in cur_tr && <><p>{cur_tr.error}</p>{cur_tr.again && <button type="button" className="btn" onClick={() => translate(page.p)}>Попробовать снова</button>}</>}
                </div>)}
            <div className="bh-text" lang="ar">
              {page.b.map((x, i) => {
                const ar = typeof x === "string" ? <p key={i}><Lit text={x} q={q} /></p>
                  : x.l <= 2 ? <h2 key={i}><Lit text={x.h} q={q} /></h2> : <h3 key={i}><Lit text={x.h} q={q} /></h3>;
                return ru?.[i] ? [ar, <p key={i + "ru"} className={typeof x === "string" ? "bh-ru" : "bh-ru bh-ru-h"} lang="ru" dir="ltr">{ru[i]}</p>] : ar;
              })}
            </div>
            <div className="bh-foot">
              <button type="button" className="bh-cite" onClick={() => navigator.clipboard?.writeText(cite)} title="Скопировать ссылку на источник">{cite}</button>
              {q && <button type="button" className="bh-cite" onClick={() => { setQ(""); const u = new URLSearchParams(location.search); u.delete("q"); history.replaceState(history.state, "", `${location.pathname}?${u}`); }}>Убрать подсветку «{q}»</button>}
            </div>
            {at === pages!.length - 1 && next && <p className="bh-next"><Link className="btn full" href={`/library/bihar/${next}`}>Том {next} →</Link></p>}
            {at === 0 && prev && <p className="bh-next"><Link className="btn" href={`/library/bihar/${prev}?p=last`}>← Том {prev}</Link></p>}
          </>
        )}
      </article>

      <div className="rbar" ref={bar}>
        <div className="rbar-line" style={{ transform: `scaleX(${pages ? (at + 1) / pages.length : 0})` }} />
        {open && (
          <nav className="toc bh-toc" aria-label={`Оглавление тома ${v}`}><ol data-lenis-prevent>
            {toc.length ? toc.map((t, i) => <li key={i} data-l={t.l}><button type="button" aria-current={part === t ? "true" : undefined} onClick={() => go(t.p)}><span lang="ar">{t.t}</span><small>{t.p}</small></button></li>)
              : <li><button type="button" onClick={() => go(first)}>Начало тома</button></li>}
          </ol></nav>
        )}
        <button type="button" className="rbar-part" aria-expanded={open} disabled={!pages} onClick={() => setOpen(!open)}><span lang="ar">{part?.t ?? `الجزء ${v}`}</span><small>Оглавление</small></button>
        <form className="pdf-nav" onSubmit={(e) => { e.preventDefault(); go(+input.current!.value || cur); input.current!.blur(); }}>
          <button type="button" aria-label="Предыдущая страница" disabled={!pages || at === 0} onClick={() => step(-1)}>←</button>
          <label htmlFor="bh-p" className="sr-only">Номер страницы</label>
          <input ref={input} id="bh-p" inputMode="numeric" defaultValue={cur} onFocus={(e) => e.target.select()} />
          <span>из {last}</span>
          <button type="button" aria-label="Следующая страница" disabled={!pages || at === pages.length - 1} onClick={() => step(1)}>→</button>
        </form>
        <div className="rbar-set" role="group" aria-label="Размер текста">
          <button type="button" aria-label="Мельче" disabled={size === 0} onClick={() => { setSize(size - 1); put("bihar-size", String(size - 1)); }}>А−</button>
          <button type="button" aria-label="Крупнее" disabled={size === SIZES.length - 1} onClick={() => { setSize(size + 1); put("bihar-size", String(size + 1)); }}>А+</button>
        </div>
      </div>
    </>
  );
}
