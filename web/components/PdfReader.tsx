"use client";
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { useCallback, useEffect, useRef, useState } from "react";
import { getLenis } from "@/lib/lenis";

const ZOOM = [0.6, 0.8, 1, 1.25, 1.6, 2.1];
const get = (k: string, d: number) => { try { return +(localStorage.getItem(k) ?? d) || d; } catch { return d; } };
const put = (k: string, v: number | string) => { try { localStorage.setItem(k, String(v)); } catch {} };

export default function PdfReader({ id, file, title, pages }: { id: string; file: string; title: string; pages: number }) {
  const box = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [state, setState] = useState<"wait" | "load" | "ok" | "fail">("wait");
  const [pct, setPct] = useState<number | null>(null);
  const [ratio, setRatio] = useState(1.414);
  const [page, setPage] = useState(1), [zoom, setZoom] = useState(2), [night, setNight] = useState(true);
  const [resume, setResume] = useState(0), [tries, setTries] = useState(0);

  useEffect(() => { setResume(get("book-" + id, 0)); setNight(get("night", 2) === 2); }, [id]);

  // PDF грузим, только когда читатель дошёл до него
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setState((s) => (s === "wait" ? "load" : s)); io.disconnect(); } }, { rootMargin: "300px" });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);

  const loading = state !== "wait";
  useEffect(() => {
    if (!loading) return;
    let dead = false, task: PDFDocumentLoadingTask | null = null;
    (async () => {
      try {
        const pj = await import("pdfjs-dist");
        pj.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
        if (dead) return;
        task = pj.getDocument({ url: file, cMapUrl: "/pdfjs/cmaps/", cMapPacked: true, standardFontDataUrl: "/pdfjs/standard_fonts/", wasmUrl: "/pdfjs/wasm/", iccUrl: "/pdfjs/iccs/", disableAutoFetch: true, disableStream: true, rangeChunkSize: 262144 });
        task.onProgress = ({ loaded, total }: { loaded: number; total: number }) => { if (total) setPct(Math.min(100, Math.round((loaded / total) * 100))); };
        const d = await task.promise;
        if (dead) return;
        const v = (await d.getPage(1)).getViewport({ scale: 1 });
        setRatio(v.height / v.width); setDoc(d); setState("ok");
      } catch (e) { if (!dead) { console.warn(e); setState("fail"); } }
    })();
    return () => { dead = true; task?.destroy(); setDoc(null); };
  }, [file, loading, tries]);

  // рисуем страницы рядом с экраном, дальние освобождаем
  useEffect(() => {
    if (!doc) return;
    const jobs = new Map<Element, RenderTask>(); const els = [...box.current!.querySelectorAll<HTMLElement>("[data-p]")];
    let dead = false;
    const clear = (el: HTMLElement) => { jobs.get(el)?.cancel(); jobs.delete(el); const c = el.querySelector("canvas"); if (c) { c.width = c.height = 0; c.remove(); } delete el.dataset.on; };
    const draw = async (el: HTMLElement) => {
      if (el.dataset.on) return;
      el.dataset.on = "1";
      try {
        const p = await doc.getPage(+el.dataset.p!);
        if (dead || !el.dataset.on) return;
        const base = p.getViewport({ scale: 1 }), w = el.clientWidth, dpr = Math.min(devicePixelRatio, 2);
        el.style.aspectRatio = `${base.width} / ${base.height}`;
        const c = document.createElement("canvas"), v = p.getViewport({ scale: (w / base.width) * dpr });
        c.width = v.width; c.height = v.height; c.setAttribute("role", "img"); c.setAttribute("aria-label", `Страница ${el.dataset.p}`);
        const job = p.render({ canvas: c, viewport: v }); jobs.set(el, job);
        await job.promise; jobs.delete(el);
        if (!dead && el.dataset.on) el.append(c);
      } catch (e) { if ((e as Error).name !== "RenderingCancelledException") console.warn(e); delete el.dataset.on; }
    };
    const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? draw(e.target as HTMLElement) : clear(e.target as HTMLElement))), { rootMargin: "120% 0px" });
    els.forEach((e) => io.observe(e));
    return () => { dead = true; io.disconnect(); els.forEach(clear); };
  }, [doc, zoom]);

  useEffect(() => {
    if (!doc) return;
    const els = [...box.current!.querySelectorAll<HTMLElement>("[data-p]")];
    let raf = 0, last = 0, timer = 0;
    const run = () => {
      raf = requestAnimationFrame(run);
      const line = innerHeight * 0.45; let lo = 0, hi = els.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (els[m].getBoundingClientRect().bottom < line) lo = m + 1; else hi = m; }
      if (lo + 1 === last) return;
      last = lo + 1; setPage(last);
      if (input.current && document.activeElement !== input.current) input.current.value = String(last);
      clearTimeout(timer); if (last > 1) timer = window.setTimeout(() => put("book-" + id, last), 500);
    };
    raf = requestAnimationFrame(run);
    return () => { cancelAnimationFrame(raf); clearTimeout(timer); };
  }, [doc, id]);

  const goTo = useCallback((n: number) => {
    const k = Math.max(1, Math.min(doc?.numPages ?? pages, n));
    const el = box.current?.querySelector(`[data-p="${k}"]`);
    if (!el) return;
    const y = el.getBoundingClientRect().top + scrollY - 92, l = getLenis();
    if (l) { l.resize(); l.scrollTo(y, { immediate: true, force: true }); } else scrollTo(0, y);
  }, [doc, pages]);

  useEffect(() => {
    if (!doc) return;
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).matches("input,textarea,select") || e.metaKey || e.ctrlKey || e.altKey) return;
      const r = box.current!.getBoundingClientRect(); if (r.top > innerHeight * 0.6 || r.bottom < 0) return;
      if (e.key === "ArrowRight") goTo(page + 1); if (e.key === "ArrowLeft") goTo(page - 1);
    };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  }, [doc, page, goTo]);

  const changeZoom = (z: number) => { const keep = page; setZoom(z); requestAnimationFrame(() => requestAnimationFrame(() => goTo(keep))); };
  const total = doc?.numPages ?? pages;

  return (
    <section className="pdf" aria-label={`Чтение: ${title}`} data-night={night ? "" : undefined}>
      {state !== "ok" && (
        <div className="pdf-state" role="status">
          {state === "fail" ? <><p>Не удалось открыть книгу. Проверьте соединение или скачайте файл.</p><div className="row"><button type="button" className="btn full" onClick={() => { setPct(null); setState("load"); setTries(tries + 1); }}>Попробовать снова</button><a className="btn" href={file} download>Скачать PDF</a></div></>
            : <p>Открываем книгу{pct !== null && pct < 100 ? `, ${pct}%` : "…"}</p>}
        </div>
      )}
      {state === "ok" && resume > 1 && <p className="pdf-resume"><button type="button" className="btn full" onClick={() => { goTo(resume); setResume(0); }}>Продолжить со страницы {resume}</button></p>}
      <div ref={box} className="pdf-pages" style={{ "--z": ZOOM[zoom] } as React.CSSProperties}>
        {state === "ok" && <div className="pdf-col">{Array.from({ length: total }, (_, i) => <div key={i} className="pdf-page" data-p={i + 1} style={{ aspectRatio: `1 / ${ratio}` }} />)}</div>}
      </div>
      {state === "ok" && (
        <div className="rbar">
          <div className="rbar-line" style={{ transform: `scaleX(${page / total})` }} />
          <form className="pdf-nav" onSubmit={(e) => { e.preventDefault(); goTo(+input.current!.value || page); input.current!.blur(); }}>
            <button type="button" aria-label="Предыдущая страница" disabled={page <= 1} onClick={() => goTo(page - 1)}>←</button>
            <label htmlFor="pdf-p" className="sr-only">Номер страницы</label>
            <input ref={input} id="pdf-p" inputMode="numeric" defaultValue="1" onFocus={(e) => e.target.select()} onBlur={(e) => { e.target.value = String(page); }} />
            <span>из {total}</span>
            <button type="button" aria-label="Следующая страница" disabled={page >= total} onClick={() => goTo(page + 1)}>→</button>
          </form>
          <div className="rbar-set" role="group" aria-label="Вид страницы">
            <button type="button" aria-label="Мельче" disabled={zoom === 0} onClick={() => changeZoom(zoom - 1)}>−</button>
            <button type="button" aria-label="Крупнее" disabled={zoom === ZOOM.length - 1} onClick={() => changeZoom(zoom + 1)}>+</button>
            <button type="button" aria-pressed={night} onClick={() => { setNight(!night); put("night", night ? 1 : 2); }}>Ночь</button>
          </div>
        </div>
      )}
    </section>
  );
}
