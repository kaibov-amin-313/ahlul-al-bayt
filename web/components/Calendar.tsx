"use client";
import { useEffect, useMemo, useState } from "react";
import { dateRu, eventsOn, MONTHS, toHijri, todayUTC, TYPES } from "@/lib/hijri";

const DAY = 86400000;
const WD = [["Пн", "Понедельник"], ["Вт", "Вторник"], ["Ср", "Среда"], ["Чт", "Четверг"], ["Пт", "Пятница"], ["Сб", "Суббота"], ["Вс", "Воскресенье"]];
const RU = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];

export default function Calendar() {
  const [today, setToday] = useState<number | null>(null);
  const [at, setAt] = useState<[number, number] | null>(null);
  const [hot, setHot] = useState<number | null>(null);
  useEffect(() => { const t = todayUTC(), d = new Date(t); setToday(t); setAt([d.getUTCFullYear(), d.getUTCMonth()]); }, []);

  const view = useMemo(() => {
    if (!at) return null;
    const [y, m] = at, first = Date.UTC(y, m, 1), n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const days = Array.from({ length: n }, (_, i) => { const t = first + i * DAY; return { t, d: i + 1, h: toHijri(t), ev: eventsOn(t) }; });
    const lead = (new Date(first).getUTCDay() + 6) % 7;
    const cells = [...Array<null>(lead).fill(null), ...days];
    const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, i) => cells.slice(i * 7, i * 7 + 7));
    const span = [...new Set(days.map((x) => x.h && MONTHS[x.h.m - 1]))].filter(Boolean).join(" и ");
    const years = [...new Set(days.map((x) => x.h?.y))].filter(Boolean).join("/");
    return { weeks, events: days.flatMap((x) => x.ev.map((e) => ({ ...e, t: x.t }))), span: `${span} ${years}` };
  }, [at]);

  if (!at || !view) return <section className="cal" data-scene="month" aria-label="Календарь" />;
  const go = (k: number) => { const d = new Date(Date.UTC(at[0], at[1] + k, 1)); setAt([d.getUTCFullYear(), d.getUTCMonth()]); setHot(null); };
  const cur = new Date(today!), isNow = cur.getUTCFullYear() === at[0] && cur.getUTCMonth() === at[1];

  return (
    <section className="cal" id="calendar" data-scene="month" aria-labelledby="cal-h">
      <div className="cal-top">
        <div aria-live="polite"><h2 id="cal-h">{RU[at[1]]} {at[0]}</h2><p>{view.span}</p></div>
        <div className="cal-nav">
          {!isNow && <button type="button" onClick={() => { setAt([cur.getUTCFullYear(), cur.getUTCMonth()]); setHot(null); }}>Сегодня</button>}
          <button type="button" onClick={() => go(-1)}>{RU[(at[1] + 11) % 12]}</button>
          <button type="button" onClick={() => go(1)}>{RU[(at[1] + 1) % 12]}</button>
        </div>
      </div>
      <div className="cal-body">
        <table>
          <caption className="sr-only">Григорианские числа, под ними числа хиджры</caption>
          <thead><tr>{WD.map(([s, l]) => <th key={s} scope="col" abbr={l}>{s}</th>)}</tr></thead>
          <tbody>
            {view.weeks.map((w, i) => (
              <tr key={i}>
                {Array.from({ length: 7 }, (_, k) => w[k] ?? null).map((c, k) => c ? (
                  <td key={k} data-ev={c.ev.length ? "" : undefined} data-hot={hot === c.t ? "" : undefined} aria-current={c.t === today ? "date" : undefined}
                    onMouseEnter={() => setHot(c.ev.length ? c.t : null)} onMouseLeave={() => setHot(null)}>
                    <b>{c.d}</b><span>{c.h?.d}</span>{c.ev.length > 0 && <em className="sr-only">: {c.ev.map((e) => e.name).join("; ")}</em>}
                  </td>
                ) : <td key={k} className="no" />)}
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="cal-list">
          {view.events.length === 0 && <li className="none">В этом месяце памятных дат нет.</li>}
          {view.events.map((e) => (
            <li key={e.t + e.name} data-hot={hot === e.t ? "" : undefined} onMouseEnter={() => setHot(e.t)} onMouseLeave={() => setHot(null)}>
              <span>{dateRu(e.t)}<small>{e.h.d} {MONTHS[e.h.m - 1]}</small></span>
              <div>{e.name}<small>{TYPES[e.type]}</small></div>
            </li>
          ))}
        </ul>
      </div>
      <p className="hint">Даты зависят от наблюдения луны и могут отличаться на один день.</p>
    </section>
  );
}
