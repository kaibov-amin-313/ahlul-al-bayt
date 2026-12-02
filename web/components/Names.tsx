"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { setAim, setStep } from "@/lib/light";
import { glue, type Masum } from "@/lib/masumin";

// Луч идёт за курсором, фокусом или, на телефоне, за строкой в середине экрана
export default function Names({ list }: { list: Pick<Masum, "slug" | "name" | "ar" | "title">[] }) {
  const ul = useRef<HTMLOListElement>(null);
  const picked = useRef<number | null>(null);
  const [on, setOn] = useState(0);
  useEffect(() => {
    let raf = 0, last = -1;
    const rows = [...ul.current!.children] as HTMLElement[];
    const mid = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return r.y + r.height / 2; };
    const run = () => {
      raf = requestAnimationFrame(run);
      let i = picked.current ?? 0;
      if (picked.current === null) {
        const c = innerHeight * 0.46;
        rows.forEach((r, k) => { if (Math.abs(mid(r) - c) < Math.abs(mid(rows[i]) - c)) i = k; });
      }
      if (i !== last) { last = i; setOn(i); setStep(i); }
      setAim(Math.max(-0.5, Math.min(0.5, 0.5 - mid(rows[i]) / innerHeight)));
    };
    raf = requestAnimationFrame(run);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <ol ref={ul} className="names" onMouseLeave={() => { picked.current = null; }}>
      {list.map((m, i) => (
        <li key={m.slug} data-on={on === i || undefined} onMouseEnter={() => { picked.current = i; }} onFocus={() => { picked.current = i; }} onBlur={() => { picked.current = null; }} onTouchStart={() => { picked.current = null; }}>
          <Link href={`/imams/${m.slug}`}><span className="n-ar" lang="ar">{m.ar}</span><span className="n-n">{glue(m.name)}</span><span className="n-t">{m.title}</span></Link>
        </li>
      ))}
    </ol>
  );
}
