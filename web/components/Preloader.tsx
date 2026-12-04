"use client";
import { useEffect, useRef } from "react";
import { gate, openGate } from "@/lib/gate";
import { current, target } from "@/lib/light";
import { N, SITE, turn } from "@/lib/marks";

const SHOW = 1220, MAX = 3500; // сколько горит знак и сколько ждём загрузку

// Лепестки зажигаются по одному, пока грузятся шрифты и свет. Потом знак улетает туда, где стоит источник, и становится шамсой.
export default function Preloader() {
  const root = useRef<HTMLDivElement>(null), mark = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const html = document.documentElement, el = root.current!, m = mark.current!;
    if (!html.classList.contains("pre")) return;
    const t0 = performance.now();
    let done = false, timer = 0;
    const anims: Animation[] = [];
    const end = () => { html.classList.remove("pre"); };

    const leave = () => {
      if (done) return;
      done = true; clearInterval(timer); off();
      const b = m.getBoundingClientRect(), H = innerHeight, a = (Math.PI * 2) / N;
      const dx = innerWidth / 2 + target.x * H - (b.x + b.width / 2), dy = H / 2 - target.y * H - (b.y + b.height / 2);
      const k = target.engrave > 0.05 ? (target.r * H * 0.875) / (b.width * (50 / 104)) : 0.25;
      // поворачиваем знак так, чтобы его лепестки легли на лепестки шамсы
      let rot = (target.angle - target.step * a - Math.PI / 2) % a; if (rot > a / 2) rot -= a; if (rot < -a / 2) rot += a;
      const ease = "cubic-bezier(.76,0,.18,1)", ms = 1050;
      anims.push(m.animate([{ transform: "none" }, { transform: `translate(${dx}px,${dy}px) scale(${k}) rotate(${-rot}rad)` }], { duration: ms, easing: ease, fill: "forwards" }));
      anims.push(el.querySelector<HTMLElement>(".pre-bg")!.animate([{ opacity: 1 }, { opacity: 1, offset: 0.28 }, { opacity: 0 }], { duration: ms, easing: "ease-in-out", fill: "forwards" }));
      anims.push(m.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: ms, fill: "forwards" }));
      Object.assign(current, target, { power: 0, engrave: 0, lit: 0 });
      window.setTimeout(openGate, ms * 0.34);
      window.setTimeout(end, ms + 40);
    };
    // сначала дожидаемся света и шрифтов, потом зажигаем лепестки: так анимация идёт по свободному потоку и не дёргается
    let lit = 0;
    const go = () => { if (lit || done) return; lit = performance.now(); el.classList.add("go"); };
    Promise.all([document.fonts?.ready, new Promise<void>((r) => { const id = setInterval(() => { if (document.querySelector<HTMLCanvasElement>("canvas.light")?.dataset.on !== undefined) { clearInterval(id); r(); } }, 30); })]).then(() => setTimeout(go, Math.max(0, 420 - (performance.now() - t0))));
    timer = window.setInterval(() => {
      const now = performance.now();
      if (!lit && now - t0 > MAX) go();
      if (lit && now - lit > SHOW) leave();
    }, 40);
    // любое действие пропускает заставку
    const skip = () => { if (performance.now() - t0 > 120) leave(); };
    const ev = ["pointerdown", "keydown", "wheel", "touchmove"] as const;
    ev.forEach((e) => addEventListener(e, skip, { passive: true }));
    function off() { ev.forEach((e) => removeEventListener(e, skip)); }
    const safety = window.setTimeout(() => { openGate(); end(); }, MAX + SHOW + 2500);
    return () => { clearInterval(timer); clearTimeout(safety); off(); if (!done && !gate.closed) end(); };
  }, []);

  return (
    <div className="pre-screen" ref={root} aria-hidden="true">
      <div className="pre-bg" />
      <div className="pre-mark" ref={mark}>
        <div className="pre-glow" />
        {Array.from({ length: N }, (_, i) => (
          <svg key={i} viewBox="-52 -52 104 104" className={i ? "pre-p" : "pre-p pre-veil"} style={{ "--i": i || N, "--a": `${turn(i)}deg` } as React.CSSProperties}>
            <path d={i ? SITE.d : SITE.veil} fillRule="evenodd" />
          </svg>
        ))}
        <svg viewBox="-52 -52 104 104" className="pre-src"><circle r={SITE.r} /></svg>
      </div>
    </div>
  );
}
