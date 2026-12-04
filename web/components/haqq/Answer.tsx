"use client";
import Link from "next/link";
import { CATEGORIES } from "@/lib/haqq/types";
import type { Cite, Result, Source } from "@/lib/haqq/types";

const Ar = ({ s, hl }: { s: Source; hl?: [number, number] }) => <p className="hq-ar" lang="ar">{hl ? <>{s.ar.slice(0, hl[0])}<mark>{s.ar.slice(hl[0], hl[1])}</mark>{s.ar.slice(hl[1])}</> : s.ar}</p>;
// «CC BY-NC-SA 4.0» из описания лицензии → ссылка на её текст
const lic = (l?: string | null) => {
  const m = l?.match(/CC (BY(?:-[A-Z]{2})*) (\d\.\d)/);
  return m ? { name: `CC ${m[1]} ${m[2]}`, url: `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/` } : null;
};
const None = ({ kind }: { kind: "not_found" | "needs_scholar" }) => kind === "needs_scholar"
  ? <p className="hq-none">Это вопрос о постановлении для вашего случая. Haqq только показывает, что сказано в источниках. Обратитесь к своему марджа или знающему человеку.</p>
  : <p className="hq-none">В источниках, которые сейчас подключены, ответа не нашлось. Попробуйте спросить другими словами.</p>;

export function Answer({ id, res, active, onActive, compact = false }: { id: number; res: Result; active?: { n: number; c: number } | null; onActive?: (a: { n: number; c: number } | null, el?: HTMLElement) => void; compact?: boolean }) {
  if (res.status !== "answered") return <None kind={res.status} />;
  const claims = compact ? res.claims.slice(0, 3) : res.claims;
  const used = new Set(claims.flatMap((c) => c.cites.map((x) => x.n)));
  const sources = compact ? res.sources.filter((s) => used.has(s.n)).slice(0, 2) : res.sources;
  const hlOf = (n: number): Cite | undefined => (active?.n === n && active.c >= 0 ? res.claims[active.c]?.cites.find((x) => x.n === n) : undefined) ?? res.claims.flatMap((c) => c.cites).find((x) => x.n === n);
  const card = (n: number) => document.getElementById(`hq-${id}-${n}`);
  return (
    <div className="hq-answer">
      <div className="hq-claims">
        {claims.map((c, i) => (
          <p key={i} data-on={active?.c === i ? "" : undefined}>{c.text}{" "}
            <span className="hq-refs">{c.cites.map((x) => compact
              ? <sup key={x.n}>{x.n}</sup>
              : <a key={x.n} href={`#hq-${id}-${x.n}`} aria-label={`Источник ${x.n}: ${res.sources[x.n - 1].title} ${res.sources[x.n - 1].ref}`}
                  onMouseEnter={() => onActive?.({ n: x.n, c: i }, card(x.n) ?? undefined)} onFocus={() => onActive?.({ n: x.n, c: i }, card(x.n) ?? undefined)}
                  onClick={(e) => { e.preventDefault(); const el = card(x.n); onActive?.({ n: x.n, c: i }, el ?? undefined); if (el && (el.getBoundingClientRect().bottom > innerHeight || el.getBoundingClientRect().top < 90)) el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); el?.focus({ preventScroll: true }); }}>{x.n}</a>)}</span>
          </p>
        ))}
      </div>
      <ol className="hq-sources">
        {sources.map((s) => (
          <li key={s.n} id={compact ? undefined : `hq-${id}-${s.n}`} tabIndex={compact ? undefined : -1} data-on={active?.n === s.n ? "" : undefined} onMouseEnter={(e) => onActive?.({ n: s.n, c: -1 }, e.currentTarget)}>
            <p className="hq-ref"><b>{s.n}</b> {s.title} {s.ref}{!compact && <small>{[CATEGORIES[s.category] !== s.title && CATEGORIES[s.category], s.author, s.grade].filter(Boolean).join(", ")}</small>}</p>
            <Ar s={s} hl={hlOf(s.n)?.hl} />
            {s.ru && <p className="hq-ru">{s.ru}</p>}
            {!compact && <p className="hq-credit">Текст: {s.creditUrl ? <a href={s.creditUrl} target="_blank" rel="noreferrer">{s.credit}</a> : s.credit}{lic(s.license) && <>{", "}<a href={lic(s.license)!.url} target="_blank" rel="noreferrer">{lic(s.license)!.name}</a></>}{s.url && <>{" · "}<a href={s.url} target="_blank" rel="noreferrer">Открыть в источнике</a></>}</p>}
          </li>
        ))}
      </ol>
      {compact && (res.claims.length > claims.length || res.sources.length > sources.length) && <Link className="more" href="/haqq">Весь ответ и источники: {res.sources.length}</Link>}
    </div>
  );
}
