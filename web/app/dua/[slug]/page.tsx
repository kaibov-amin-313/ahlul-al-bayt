import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import Reader from "@/components/Reader";
import Scenes from "@/components/Scenes";
import { getDua, listed, showTranslation } from "@/lib/duas";
type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => listed.map(([slug]) => ({ slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug, d = getDua(slug);
  // «Дуа Кумайль текст на русском» — так ищут; описание это отражает
  return { title: d && (showTranslation ? `${d.title}: текст, транскрипция и перевод` : d.title), description: d && (showTranslation ? `${d.desc} Арабский текст, транскрипция и перевод на русский язык.` : d.desc), alternates: { canonical: `/dua/${slug}` } };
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
          <Reader slug={slug} verses={d.verses} translated={showTranslation} note={showTranslation ? "Перевод и транскрипция: Ahlul al-Bayt" : "Русский перевод скоро появится."} />
        </div>
      </main>
      <Footer /><Scenes />
    </>
  );
}
