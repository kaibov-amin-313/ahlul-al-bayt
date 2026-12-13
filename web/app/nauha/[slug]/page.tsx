import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import Listen from "@/components/Listen";
import Reader from "@/components/Reader";
import Scenes from "@/components/Scenes";
import { getNauha, nauha } from "@/lib/nauha";
type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => nauha.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug, n = getNauha(slug);
  return { title: n && `${n.title} — ${n.kind.toLowerCase()}, ${n.by}: слушать и текст`, description: n && `${n.about ?? `${n.kind} «${n.title}».`} Исполняет ${n.by}. Слушайте онлайн, читайте текст с переводом.`, alternates: { canonical: `/nauha/${slug}` } };
}
export default async function Page({ params }: Props) {
  const { slug } = await params, n = getNauha(slug);
  if (!n) notFound();
  const text = [n.orig ?? n.title, "", ...n.lines.map((l) => [l.section, l.ar, l.tr, l.ru].filter(Boolean).join("\n")), "", `${n.kind}: ${n.title} — ${n.by}`, `https://www.ahlul-al-bayt.org/nauha/${slug}`].join("\n");
  return (
    <>
      <main id="main">
        <header className="dua-head" data-scene="shelf">
          {n.orig && <p className="s-ar rise" lang="ar">{n.orig}</p>}
          <h1 className="rise">{n.title}</h1>
          <p className="rise">{n.kind} · {n.by} · {n.lang}{n.about ? `. ${n.about}` : ""}</p>
          <div className="rise"><Listen src={n.audio} text={text} title={n.title} /></div>
          <p className="listen-rights rise">{n.rights}</p>
        </header>
        <div className="dua-body" data-scene="read">
          <Reader slug={`nauha-${slug}`} verses={n.lines} translated note="" />
        </div>
      </main>
      <Footer /><Scenes />
    </>
  );
}
