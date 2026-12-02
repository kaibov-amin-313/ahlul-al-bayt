import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import Reader from "@/components/Reader";
import Scenes from "@/components/Scenes";
import { duas, getDua, showTranslation } from "@/lib/duas";
type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(duas).map((slug) => ({ slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = getDua((await params).slug);
  return { title: d?.title, description: d?.desc };
}
export default async function Page({ params }: Props) {
  const { slug } = await params, d = getDua(slug);
  if (!d) notFound();
  return (
    <>
      <main id="main">
        <header className="dua-head" data-scene="shelf">
          <p className="s-ar rise" lang="ar">{d.ar}</p>
          <h1 className="rise">{d.title}</h1>
          <p className="rise">{d.desc}</p>
        </header>
        <div className="dua-body" data-scene="read">
          <Reader slug={slug} verses={d.verses} translated={showTranslation} note={showTranslation ? "Перевод и транскрипция: arsh313.com" : "Русский перевод появится после согласия переводчика."} />
        </div>
      </main>
      <Footer /><Scenes />
    </>
  );
}
