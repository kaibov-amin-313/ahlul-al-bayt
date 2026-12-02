"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { setScene, setStep, type Scene } from "@/lib/light";
gsap.registerPlugin(useGSAP, ScrollTrigger);

// Секции с data-scene управляют светом; первая включается сразу, чтобы свет перелетел при переходе
export default function Scenes({ step }: { step?: number }) {
  useGSAP(() => {
    const all = gsap.utils.toArray<HTMLElement>("main [data-scene], footer[data-scene]");
    if (step !== undefined) setStep(step);
    if (all[0]) setScene(all[0].dataset.scene as Scene);
    all.forEach((el) => {
      const set = () => { if (step !== undefined) setStep(el.dataset.step ? +el.dataset.step : step); setScene(el.dataset.scene as Scene); };
      ScrollTrigger.create({ trigger: el, start: "top 55%", end: "bottom 55%", onEnter: set, onEnterBack: set });
    });
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.utils.toArray<HTMLElement>(".rise").forEach((el, i) =>
        gsap.from(el, { autoAlpha: 0, y: 34, duration: 1.1, delay: i < 5 ? 0.15 + i * 0.09 : 0, ease: "power3.out", scrollTrigger: { trigger: el, start: "top bottom" } }));
    });
  });
  return null;
}
