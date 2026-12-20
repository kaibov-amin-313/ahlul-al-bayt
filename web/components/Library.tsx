"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { books, HTML_LANG, LANGS, pagesRu, plural, THEMES } from "@/lib/books";
import { setAim } from "@/lib/light";
import { glue } from "@/lib/masumin";
import Binding from "./Binding";

const STEP = 24;
// «имам» находит и «İmam»: сводим кириллицу и азербайджанскую латиницу к одному виду
const MAP: Record<string, string> = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "j", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "s", ч: "c", ш: "s", щ: "s", ъ: "", ы: "i", ь: "", э: "e", ю: "yu", я: "ya", ғ: "g", қ: "k", ҳ: "h", ў: "u", ҷ: "c", ӣ: "i", ӯ: "u", ə: "e", ı: "i", ö: "o", ü: "u", ğ: "g", ş: "s", ç: "c", q: "k", x: "h" };
const norm = (s: string) => [...s.toLowerCase().normalize("NFC").replace(/i\u0307/g, "i")].map((c) => MAP[c] ?? c).join("").replace(/\s+/g, " ");

export default function Library({ bihar }: { bihar: number }) {
  const [q, setQ] = useState(""), [lang, setLang] = useState("ru"), [theme, setTheme] = useState(""), [n, setN] = useState(STEP);
  const [ready, setReady] = useState(false);
  const grid = useRef<HTMLUListElement>(null);
  const lamp = useRef<{ x: number; y: number } | null>(null);
  const firstNew = useRef<number | null>(null);

  // фильтры живут в адресе: «Назад» из книги возвращает ту же полку
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    setQ(p.get("q") ?? ""); setLang(p.has("lang") ? (LANGS[p.get("lang")!] ? p.get("lang")! : "") : "ru"); setTheme(THEMES[p.get("theme") ?? ""] ? p.get("theme")! : "");
    setN(+(sessionStorage.getItem("lib-n") ?? STEP)); setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const p = new URLSearchParams();
    if (q) p.set("q", q); if (lang !== "ru") p.set("lang", lang || "all"); if (theme) p.set("theme", theme);
    history.replaceState(history.state, "", location.pathname + (p.size ? "?" + p : ""));
    sessionStorage.setItem("lib-n", String(n));
  }, [q, lang, theme, n, ready]);

  const byLang = useMemo(() => books.filter((b) => !lang || b.lang === lang), [lang]);
  const list = useMemo(() => byLang.filter((b) => (!theme || b.theme === theme) && (!q || norm(b.title + " " + (b.by ?? "")).includes(norm(q.trim())))), [byLang, theme, q]);
  const themes = useMemo(() => Object.keys(THEMES).filter((t) => byLang.some((b) => b.theme === t)), [byLang]);
  // «Бихар аль-анвар» — не PDF, а читалка по тексту на арабском; стоит первой обложкой на любой полке, где уместен
  const withBihar = (!theme || theme === "hadith") && (!q || norm("Бихар аль-анвар аль-Маджлиси бихар bihar بحار الأنوار المجلسي").includes(norm(q.trim())));
  const count = list.length + (withBihar ? 1 : 0);
  const elsewhere = useMemo(() => (q && lang && !list.length ? books.filter((b) => norm(b.title + " " + (b.by ?? "")).includes(norm(q.trim()))).length : 0), [q, lang, list]);
  useEffect(() => { if (theme && !themes.includes(theme)) setTheme(""); }, [theme, themes]);
  useEffect(() => { if (firstNew.current !== null) { (grid.current?.children[firstNew.current]?.querySelector("a") as HTMLElement | null)?.focus({ preventScroll: true }); firstNew.current = null; } }, [n]);

  // фонарь: источник света идёт за курсором или фокусом, книги рядом с ним освещены
  useEffect(() => {
    let raf = 0; const cur = { x: innerWidth / 2, y: innerHeight * 0.5 };
    const touch = matchMedia("(hover: none)").matches;
    const move = (e: PointerEvent) => { if (e.pointerType !== "touch") lamp.current = { x: e.clientX, y: e.clientY }; };
    const focus = (e: FocusEvent) => { const t = e.target as HTMLElement; if (!t.matches(":focus-visible")) return; const r = t.getBoundingClientRect(); lamp.current = { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    addEventListener("pointermove", move, { passive: true }); grid.current!.addEventListener("focusin", focus);
    const run = () => {
      raf = requestAnimationFrame(run);
      const t = (!touch && lamp.current) || { x: innerWidth / 2, y: innerHeight * 0.46 };
      cur.x += (t.x - cur.x) * 0.12; cur.y += (t.y - cur.y) * 0.12;
      setAim(0.5 - cur.y / innerHeight, (cur.x - innerWidth / 2) / innerHeight);
      const R = Math.min(560, innerWidth * 0.62);
      // при горячей замене кода в разработке кадр может прийти, когда сетки уже нет
      if (!grid.current) return;
      for (const el of grid.current.children as unknown as HTMLElement[]) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -80 || r.top > innerHeight + 80) continue;
        const d = Math.hypot(r.x + r.width / 2 - cur.x, r.y + r.height / 2 - cur.y);
        el.style.setProperty("--lit", Math.max(0, 1 - d / R).toFixed(3));
      }
    };
    raf = requestAnimationFrame(run);
    const g = grid.current!;
    return () => { cancelAnimationFrame(raf); removeEventListener("pointermove", move); g.removeEventListener("focusin", focus); };
  }, []);

  return (
    <section className="lib" data-scene="lamp">
      <h1 className="sr-only">Библиотека</h1>
      <form role="search" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="lib-q" className="sr-only">Название или автор</label>
        <input id="lib-q" type="search" value={q} onChange={(e) => { setQ(e.target.value); setN(STEP); }} placeholder="Найти книгу" autoComplete="off" />
        <div className="lib-langs" role="group" aria-label="Язык">
          {["ru", "az", "tj", "uz", ""].map((l) => <button key={l} type="button" aria-pressed={lang === l} onClick={() => { setLang(l); setN(STEP); }}>{l ? LANGS[l] : "Все языки"} <small>{l ? books.filter((b) => b.lang === l).length : books.length}</small></button>)}
        </div>
        <div className="lib-themes" role="group" aria-label="Тема">
          <button type="button" aria-pressed={!theme} onClick={() => { setTheme(""); setN(STEP); }}>Все темы</button>
          {themes.map((t) => <button key={t} type="button" aria-pressed={theme === t} onClick={() => { setTheme(theme === t ? "" : t); setN(STEP); }}>{THEMES[t]}</button>)}
        </div>
      </form>
      <p className="lib-count" role="status">{count ? plural(count, ["книга", "книги", "книг"]) : elsewhere ? "" : "Ничего не нашлось. Попробуйте другое слово или уберите тему."}
        {elsewhere > 0 && <>На этом языке не нашлось. <button type="button" onClick={() => { setLang(""); setTheme(""); }}>Показать на других языках: {elsewhere}</button></>}</p>
      <ul className="lib-grid" ref={grid}>
        {withBihar && (
          <li><Link href="/library/bihar" prefetch={false}>
            <Binding book={{ id: "ar-110", theme: "hadith" }} />
            <span className="lib-t"><b>Бихар аль-анвар</b><span>Аллама аль-Маджлиси</span><small>Хадисы, {bihar} томов на арабском, с поиском</small></span>
          </Link></li>
        )}
        {list.slice(0, n).map((b) => (
          <li key={b.id}><Link href={`/library/${b.id}`} prefetch={false}>
            <Binding book={b} />
            <span className="lib-t"><b lang={HTML_LANG[b.lang]}>{glue(b.title)}</b>{b.by && <span>{b.by}</span>}<small>{THEMES[b.theme]}, {pagesRu(b.pages)}</small></span>
          </Link></li>
        ))}
      </ul>
      {list.length > n && <button type="button" className="btn lib-more" onClick={() => { firstNew.current = n; setN(n + STEP); }}>Показать ещё {Math.min(STEP, list.length - n)}</button>}
    </section>
  );
}
