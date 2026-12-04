"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { whenOpen } from "@/lib/gate";
import { setScene, setStep, type Scene } from "@/lib/light";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export default function Motion() {
  useGSAP(() => {
    // свет: каждая секция ставит свою сцену (работает и без анимаций)
    setScene("hero");
    gsap.utils.toArray<HTMLElement>("[data-scene]").forEach((el) => {
      const set = () => setScene(el.dataset.scene as Scene);
      ScrollTrigger.create({ trigger: el, start: "top 55%", end: "bottom 55%", onEnter: set, onEnterBack: set });
    });
    const steps = gsap.utils.toArray<HTMLElement>(".masum");
    ScrollTrigger.create({
      trigger: ".path", start: "top 50%", end: "bottom 50%",
      onUpdate: (s) => {
        // задерживаемся на каждом имени, между ними — быстрый переход
        const x = s.progress * steps.length - 0.5, i = Math.floor(x), f = x - i;
        const e = gsap.utils.clamp(0, 1, (f - 0.3) / 0.4);
        setStep(gsap.utils.clamp(0, steps.length - 1, i + e * e * (3 - 2 * e)));
      },
    });

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const intro = gsap.timeline({ paused: true });
      intro.from(".hero h1 .ch", { yPercent: 115, duration: 1.5, ease: "expo.out", stagger: 0.035 }, 0.25);
      intro.from(".hero-ar, .hero-foot > *", { autoAlpha: 0, y: 24, duration: 1.2, ease: "power3.out", stagger: 0.12 }, 0.7);
      const stop = whenOpen(() => intro.play());
      gsap.to(".hero-in", { yPercent: -14, autoAlpha: 0, ease: "none", scrollTrigger: { trigger: ".hero", start: "bottom 92%", end: "bottom 40%", scrub: true } });

      gsap.fromTo(".word .w", { opacity: 0.12 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: ".word", start: "top 45%", end: "center 52%", scrub: true } });
      gsap.from(".word-ru, .word-ref", { autoAlpha: 0, y: 30, stagger: 0.1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: ".word-ru", start: "top 78%" } });

      steps.forEach((el, i) => {
        const inner = el.querySelector(".masum-in");
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 62%", end: "bottom 38%", scrub: true } });
        tl.fromTo(inner, { autoAlpha: 0, filter: "blur(14px)", y: 60 }, { autoAlpha: 1, filter: "blur(0px)", y: 0, duration: 0.28, ease: "power2.out" });
        if (i < steps.length - 1) tl.to(inner, { autoAlpha: 0, filter: "blur(14px)", y: -60, duration: 0.28, ease: "power2.in" }, 0.72);
        else tl.to({}, { duration: 0.72 });
      });
      return stop;
    });
  });
  return null;
}
