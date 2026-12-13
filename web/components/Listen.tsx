"use client";
import { useEffect, useRef, useState } from "react";

const time = (s: number) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

// Плеер нохи и кнопка «Скопировать текст»
export default function Listen({ src, text, title }: { src: string; text: string; title: string }) {
  const a = useRef<HTMLAudioElement>(null);
  const [on, setOn] = useState(false), [t, setT] = useState(0), [d, setD] = useState(0), [copied, setCopied] = useState(false);
  useEffect(() => {
    const el = a.current!;
    const up = () => { setT(el.currentTime); setD(el.duration); };
    const end = () => setOn(false);
    el.addEventListener("timeupdate", up); el.addEventListener("loadedmetadata", up); el.addEventListener("ended", end);
    return () => { el.removeEventListener("timeupdate", up); el.removeEventListener("loadedmetadata", up); el.removeEventListener("ended", end); };
  }, []);
  const toggle = () => { const el = a.current!; if (el.paused) { el.play(); setOn(true); } else { el.pause(); setOn(false); } };
  // буфер обмена бывает закрыт (встроенный браузер Instagram, старый Safari) — тогда копируем через скрытое поле
  const copy = async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch {
      const ta = Object.assign(document.createElement("textarea"), { value: text, readOnly: true });
      ta.style.cssText = "position:fixed;opacity:0;top:0;left:0";
      document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand("copy"); } catch {}
      ta.remove();
    }
    if (ok) { setCopied(true); setTimeout(() => setCopied(false), 2200); }
  };
  return (
    <div className="listen">
      <audio ref={a} src={src} preload="metadata" />
      <button type="button" className="listen-play" onClick={toggle} aria-label={on ? "Пауза" : `Слушать: ${title}`}>
        {on ? <svg viewBox="0 0 24 24" aria-hidden><path d="M7 5h3v14H7zM14 5h3v14h-3z" /></svg> : <svg viewBox="0 0 24 24" aria-hidden><path d="M8 5v14l11-7z" /></svg>}
      </button>
      <input className="listen-bar" type="range" min={0} max={d || 0} step={0.1} value={t} aria-label="Перемотка"
        onChange={(e) => { a.current!.currentTime = +e.target.value; setT(+e.target.value); }}
        style={{ ["--p" as string]: `${d ? (t / d) * 100 : 0}%` }} />
      <span className="listen-time">{time(t)} / {time(d)}</span>
      <button type="button" className="listen-copy" onClick={copy}>{copied ? "Скопировано" : "Скопировать текст"}</button>
    </div>
  );
}
