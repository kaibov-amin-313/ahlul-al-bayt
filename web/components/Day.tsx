"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { cityNow, FARD, find, load, mins, NAMES, upcoming, type Place, type Timings } from "@/lib/prayer";
import { setSun } from "@/lib/light";
import { MONTHS, nextEvents, toHijri } from "@/lib/hijri";

const KARBALA: Place = { name: "Кербела", lat: 32.6163, lon: 44.0249 };
const W = 1200, H = 360;
const pad = (n: number) => String(n).padStart(2, "0");
type Data = { timings: Timings; tz: string; date: string };

export default function Day({ page = false }: { page?: boolean }) {
  const [place, setPlace] = useState(KARBALA);
  const [data, setData] = useState<Data | null>(null);
  const [now, setNow] = useState<{ sec: number; utc: number; date: string } | null>(null);
  const [msg, setMsg] = useState("");
  const run = useRef(0);
  const dot = useRef<SVGCircleElement>(null);

  const open = useCallback(async (p: Place, save = false) => {
    const id = ++run.current;
    setMsg("Загружаем время намаза…");
    try {
      const d = await load(p);
      if (id !== run.current) return;
      setPlace(p); setData(d); setNow(cityNow(d.tz)); setMsg("");
      if (save) try { localStorage.setItem("place", JSON.stringify(p)); } catch {}
    } catch { if (id === run.current) setMsg("Не удалось загрузить время намаза. Проверьте соединение и попробуйте ещё раз."); }
  }, []);

  useEffect(() => {
    let p = KARBALA;
    try { p = JSON.parse(localStorage.getItem("place") ?? "null") ?? KARBALA; } catch {}
    open(p);
  }, [open]);

  useEffect(() => {
    if (!data) return;
    const id = setInterval(() => {
      const n = cityNow(data.tz);
      setNow(n);
      if (n.date !== data.date) { clearInterval(id); open(place); }
    }, 1000);
    return () => clearInterval(id);
  }, [data, place, open]);

  async function search(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get("city")).trim();
    if (!q) return;
    setMsg("Ищем город…");
    try {
      const p = await find(q);
      if (p) await open(p, true); else setMsg("Город не найден. Попробуйте написать название иначе.");
    } catch { setMsg("Поиск не отвечает. Попробуйте чуть позже."); }
  }
  function locate() {
    setMsg("Определяем место…");
    if (!navigator.geolocation) return setMsg("Браузер не умеет определять место. Введите город.");
    navigator.geolocation.getCurrentPosition(
      (x) => open({ name: "Моё место", lat: x.coords.latitude, lon: x.coords.longitude }, true),
      () => setMsg("Доступ к месту закрыт. Введите город."),
    );
  }

  const t = data?.timings;
  const next = t && now ? upcoming(t, now.sec) : null;
  // суточный путь солнца — одна косинусоида, горизонт проходит через восход и закат
  const x = (m: number) => 40 + (m / 1440) * (W - 80);
  const rise = t ? mins(t.Sunrise) : 360, noon = t ? (rise + mins(t.Sunset)) / 2 : 720;
  const y = (m: number) => H / 2 - Math.cos(((m - noon) / 1440) * Math.PI * 2) * (H / 2 - 24);
  const HOR = y(rise);
  const curve = t ? Array.from({ length: 145 }, (_, i) => `${i ? "L" : "M"}${x(i * 10).toFixed(1)} ${y(Math.min(i * 10, 1439)).toFixed(1)}`).join("") : "";
  const hijri = now ? toHijri(now.utc) : null;
  const events = now ? nextEvents(now.utc, 3) : [];
  const m = now ? now.sec / 60 : 0;
  const alt = (HOR - y(m)) / Math.max(1, HOR - y(noon));

  // единственный источник света сайта становится солнцем на этой дуге
  useEffect(() => {
    let raf = 0;
    const follow = () => {
      raf = requestAnimationFrame(follow);
      const r = dot.current?.getBoundingClientRect();
      if (!r || r.bottom < -innerHeight || r.top > 2 * innerHeight) return;
      const px = Math.max(16, Math.min(innerWidth - 16, r.x + r.width / 2));
      setSun((px - innerWidth / 2) / innerHeight, 0.5 - (r.y + r.height / 2) / innerHeight, alt);
    };
    raf = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(raf);
  }, [alt]);

  return (
    <section id="day" className={page ? "day day-page" : "day"} data-scene="day" aria-labelledby="day-h">
      <div className="day-head">
        <div>
          {page ? <h1 id="day-h"><span className="sr-only">Время намаза. Следующий: </span>{next ? NAMES[next.key] : "Намаз"}</h1> : <h2 id="day-h">{next ? NAMES[next.key] : "Время намаза"}</h2>}
          <p className="day-left" role="timer" aria-live="off">
            {next ? <>через <b>{Math.floor(next.left / 3600)}:{pad(Math.floor((next.left % 3600) / 60))}:{pad(next.left % 60)}</b></> : " "}
          </p>
        </div>
        <form onSubmit={search} className="day-form">
          <label htmlFor="city">{place.name === "Моё место" ? "Моё место" : `Город: ${place.name}`}{hijri && `, ${hijri.d} ${MONTHS[hijri.m - 1]} ${hijri.y}`}</label>
          <div className="day-field">
            <input id="city" name="city" type="text" placeholder="Другой город" autoComplete="address-level2" />
            <button type="submit">Найти</button>
            <button type="button" onClick={locate}>Моё место</button>
          </div>
          <p role="status">{msg}</p>
        </form>
      </div>

      {t && (
        <svg className="day-arc" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <defs><linearGradient id="arc" x1="0" x2="1"><stop offset="0" stopColor="#dcb868" stopOpacity=".15" /><stop offset=".5" stopColor="#ffe3a6" /><stop offset="1" stopColor="#dcb868" stopOpacity=".15" /></linearGradient></defs>
          <line x1="0" x2={W} y1={HOR} y2={HOR} stroke="#dcb868" strokeOpacity=".28" />
          <path d={curve} fill="none" stroke="url(#arc)" strokeWidth="1.6" />
          {FARD.map((k) => <circle key={k} cx={x(mins(t[k]))} cy={y(mins(t[k]))} r={next?.key === k ? 9 : 5} fill={next?.key === k ? "#040906" : "#dcb868"} stroke="#dcb868" strokeWidth={next?.key === k ? 2 : 0} />)}
          <circle ref={dot} cx={x(m)} cy={y(m)} r="6" fill="#fff4da" />
        </svg>
      )}

      <ol className="day-list">
        {FARD.map((k) => (
          <li key={k} aria-current={next?.key === k ? "time" : undefined}><span>{NAMES[k]}</span><b>{t ? t[k].slice(0, 5) : "––:––"}</b></li>
        ))}
      </ol>

      {!page && events.length > 0 && (
        <div className="day-events">
          <h3>Ближайшие даты</h3>
          <ul>{events.map((e, i) => <li key={i}><span>{new Date(e.t).toLocaleDateString("ru-RU", { day: "numeric", month: "long", timeZone: "UTC" })}</span>{e.name}</li>)}</ul>
          <p>Даты зависят от наблюдения луны и могут отличаться на один день.</p>
        </div>
      )}
    </section>
  );
}
