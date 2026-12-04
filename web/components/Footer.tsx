import Link from "next/link";
import { haqqMode } from "@/lib/haqq/config";
import { haqqLink, sections } from "@/lib/sections";
export default function Footer() {
  return (
    <footer className="end" data-scene="end">
      <p className="end-ar" lang="ar">اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَآلِ مُحَمَّدٍ</p>
      <nav aria-label="Разделы"><ul>{[...sections, ...(haqqMode() === "off" ? [] : [haqqLink])].map((s) => <li key={s.name}><Link href={s.href}>{s.name}</Link></li>)}<li><a href="https://instagram.com/ahlul_al_bayt">Instagram</a></li></ul></nav>
    </footer>
  );
}
