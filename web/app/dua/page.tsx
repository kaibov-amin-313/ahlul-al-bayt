import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import Scenes from "@/components/Scenes";
import { GROUPS, listed } from "@/lib/duas";
export const metadata: Metadata = { title: "Дуа, мунаджаты и зияраты", description: "Дуа Кумайль, Тавассуль, Нудба, Ахд, Абу Хамза Сумали, Джаушан Кабир, Зиярат Ашура и другие молитвы: арабский текст, транскрипция и перевод на русский.", alternates: { canonical: "/dua" } };
export default function Page() {
  return (
    <>
      <main id="main"><section className="shelf" data-scene="shelf">
        <h1 className="sr-only">Дуа</h1>
        {GROUPS.map((g) => {
          const items = listed.filter(([, d]) => d.group === g).sort(([a]) => (a === "kumayl" ? -1 : 1));
          return items.length > 0 && (
            <section key={g} className="shelf-group">
              <h2 className="rise">{g}</h2>
              <ul>{items.map(([slug, d]) => (
                <li key={slug} className="rise"><Link href={`/dua/${slug}`}><span className="s-ar" lang="ar">{d.ar}</span><b>{d.title}</b><span className="s-t">{d.desc.split(". ")[0].replace(/\.$/, "")}.</span></Link></li>
              ))}</ul>
            </section>
          );
        })}
      </section></main>
      <Footer /><Scenes />
    </>
  );
}
