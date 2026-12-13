"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getLenis } from "@/lib/lenis";
import Mark from "./Mark";
import { haqqLink, nauhaLink, sections as base } from "@/lib/sections";
export default function Header({ haqq, nauha }: { haqq: boolean; nauha?: boolean }) {
  const sections = [...base, ...(nauha ? [nauhaLink] : []), ...(haqq ? [haqqLink] : [])];
  const dlg = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const d = dlg.current!, lenis = getLenis();
    if (open) { d.showModal(); lenis?.stop(); document.documentElement.style.overflow = "hidden"; }
    else { if (d.open) d.close(); lenis?.start(); document.documentElement.style.overflow = ""; }
  }, [open]);
  return (
    <>
      <a className="skip" href="#main">К содержанию</a>
      <header className="top">
        <Link className="mark" href="/"><Mark />Ahlul al-Bayt</Link>
        <nav className="top-nav" aria-label="Главное меню">{sections.map((s) => <Link key={s.name} href={s.href}>{s.name}</Link>)}</nav>
        <button className="top-btn" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>Меню</button>
      </header>
      <dialog ref={dlg} className="menu" aria-label="Меню" onClose={() => setOpen(false)}>
        <button className="top-btn" onClick={() => setOpen(false)}>Закрыть</button>
        <ul>{sections.map((s) => <li key={s.name}><Link href={s.href} onClick={() => setOpen(false)}>{s.name}</Link></li>)}</ul>
        <a className="menu-ig" href="https://instagram.com/ahlul_al_bayt">Instagram</a>
      </dialog>
    </>
  );
}
