"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { getLenis, setLenis } from "@/lib/lenis";
gsap.registerPlugin(ScrollTrigger);

// Плавный скролл живёт в общем слое и не пересоздаётся при переходах
export default function Smooth() {
  const path = usePathname();
  const back = useRef(false);
  const prev = useRef<string | null>(null);
  useEffect(() => {
    const pop = () => { back.current = true; };
    addEventListener("popstate", pop);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => removeEventListener("popstate", pop);
    const lenis = new Lenis({ lerp: 0.1, anchors: true });
    setLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => { removeEventListener("popstate", pop); gsap.ticker.remove(tick); lenis.destroy(); setLenis(undefined); };
  }, []);

  useEffect(() => {
    const l = getLenis();
    const wasBack = back.current, first = prev.current === null || prev.current === path;
    prev.current = path;
    back.current = false;
    if (l) {
      l.resize();
      const hash = location.hash && document.querySelector(location.hash);
      if (hash) l.scrollTo(hash as HTMLElement, { immediate: true, force: true });
      else if (!wasBack && !first) l.scrollTo(0, { immediate: true, force: true });
    }
    let timer = 0, height = document.body.offsetHeight;
    // данные приходят позже и меняют высоту страницы — пересчитываем точки скролла
    const ro = new ResizeObserver(() => {
      if (Math.abs(document.body.offsetHeight - height) < 2) return;
      height = document.body.offsetHeight;
      clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 150);
    });
    ro.observe(document.body);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => { clearTimeout(timer); ro.disconnect(); };
  }, [path]);
  return null;
}
