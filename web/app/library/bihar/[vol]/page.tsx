import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BiharReader from "@/components/BiharReader";
import Footer from "@/components/Footer";
import Scenes from "@/components/Scenes";
import { BIHAR, getVol, vols, volTheme } from "@/lib/bihar/info";

type Props = { params: Promise<{ vol: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => vols.map((x) => ({ vol: String(x.v) }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const x = getVol(+(await params).vol);
  return { title: x && `Бихар аль-анвар, том ${x.v}`, description: x && `«Бихар аль-анвар» аль-Маджлиси, том ${x.v}: ${volTheme(x)}. Арабский текст, ${x.n} страниц, оглавление и поиск.`, alternates: { canonical: `/library/bihar/${x?.v}` } };
}
export default async function Page({ params }: Props) {
  const x = getVol(+(await params).vol);
  if (!x) notFound();
  const i = vols.indexOf(x);
  return (
    <>
      <main id="main">
        <header className="bh-head" data-scene="read">
          <p><Link href="/library/bihar">{BIHAR.title}</Link></p>
          <h1>Том {x.v}</h1>
          <p className="s-ar" lang="ar">{volTheme(x)}</p>
        </header>
        <BiharReader v={x.v} first={x.first} last={x.last} toc={x.toc} prev={vols[i - 1]?.v} next={vols[i + 1]?.v} />
        <p className="bh-credit"><a href={BIHAR.creditUrl} rel="noopener">{BIHAR.credit}</a></p>
      </main>
      <Footer /><Scenes />
    </>
  );
}
