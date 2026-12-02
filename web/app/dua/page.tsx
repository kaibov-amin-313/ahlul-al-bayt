import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import Scenes from "@/components/Scenes";
import { duas } from "@/lib/duas";
export const metadata: Metadata = { title: "Дуа" };
export default function Page() {
  return (
    <>
      <main id="main"><section className="shelf" data-scene="shelf">
        <h1 className="sr-only">Дуа</h1>
        <ul>{Object.entries(duas).sort(([a]) => (a === "kumayl" ? -1 : 1)).map(([slug, d]) => (
          <li key={slug} className="rise"><Link href={`/dua/${slug}`}><span className="s-ar" lang="ar">{d.ar}</span><b>{d.title}</b><span className="s-t">{d.desc.split(". ")[0]}.</span></Link></li>
        ))}</ul>
      </section></main>
      <Footer /><Scenes />
    </>
  );
}
