import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import Scenes from "@/components/Scenes";
import { nauha } from "@/lib/nauha";
export const metadata: Metadata = { title: "Нохи и марсии", description: "Нохи и марсии об Ахль аль-Байт: слушайте онлайн, читайте текст с переводом и копируйте его.", alternates: { canonical: "/nauha" } };
export default function Page() {
  if (!nauha.length) notFound(); // раздел появится, когда добавлена первая ноха
  return (
    <>
      <main id="main"><section className="shelf" data-scene="shelf">
        <h1 className="sr-only">Нохи и марсии</h1>
        {(["Ноха", "Марсия"] as const).map((k) => {
          const items = nauha.filter((n) => n.kind === k);
          return items.length > 0 && (
            <section key={k} className="shelf-group">
              <h2 className="rise">{k === "Ноха" ? "Нохи" : "Марсии"}</h2>
              <ul>{items.map((n) => (
                <li key={n.slug} className="rise"><Link href={`/nauha/${n.slug}`}>{n.orig && <span className="s-ar" lang="ar">{n.orig}</span>}<b>{n.title}</b><span className="s-t">{n.by} · {n.lang}</span></Link></li>
              ))}</ul>
            </section>
          );
        })}
      </section></main>
      <Footer /><Scenes />
    </>
  );
}
