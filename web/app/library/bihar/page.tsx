import type { Metadata } from "next";
import Link from "next/link";
import BiharSearch from "@/components/BiharSearch";
import Binding from "@/components/Binding";
import Footer from "@/components/Footer";
import Scenes from "@/components/Scenes";
import { BIHAR, pagesTotal, vols, volTheme } from "@/lib/bihar/info";

export const metadata: Metadata = {
  title: "Бихар аль-анвар — читать онлайн на арабском",
  description: `«Бихар аль-анвар» аль-Маджлиси: ${vols.length} томов, ${pagesTotal.toLocaleString("ru")} страниц арабского текста с поиском по всем томам. Номера томов и страниц — как в печатном издании.`,
  alternates: { canonical: "/library/bihar" },
};

export default function Page() {
  return (
    <>
      <main id="main">
        <header className="book-head" data-scene="book">
          <div className="book-cover"><Binding book={{ id: "ar-110", theme: "hadith" }} /></div>
          <div>
            <p className="s-ar" lang="ar">{BIHAR.arFull}</p>
            <h1>{BIHAR.title}</h1>
            <dl>
              <div><dt>Автор</dt><dd>{BIHAR.by}</dd></div>
              <div><dt>Тема</dt><dd><Link href="/library?lang=all&theme=hadith">Хадисы и изречения</Link></dd></div>
              <div><dt>Язык</dt><dd>Арабский</dd></div>
              <div><dt>Объём</dt><dd>{vols.length} томов, {pagesTotal.toLocaleString("ru")} страниц</dd></div>
              <div><dt>Издание</dt><dd>{BIHAR.edition}</dd></div>
            </dl>
            <div className="row"><Link className="btn full" href="/library/bihar/1">Читать с первого тома</Link><a className="btn" href="#search">Поиск по тексту</a></div>
          </div>
        </header>

        <section className="bh-about" data-scene="read">
          <p>«Бихар аль-анвар» («Моря светов») — самый большой свод шиитских хадисов. Аллама аль-Маджлиси собрал в нём предания Пророка ﷺ и имамов Ахль аль-Байт (а) из сотен книг и разложил их по темам: разум и знание, единобожие, пророки, жизнь Пророка ﷺ и каждого из имамов, Судный день, нравственность, дуа, законы. Под многими хадисами — его собственные пояснения, они начинаются словом «بيان».</p>
          <p>Номера томов и страниц совпадают с печатным изданием, поэтому ссылку вида «Бихар аль-анвар, т. 23, с. 45» можно открыть и сверить. В цифровом тексте нет тома 103 и последних томов издания.</p>
        </section>

        <BiharSearch />

        <section className="bh-vols" aria-labelledby="bh-v">
          <h2 id="bh-v">Тома</h2>
          <ol>
            {vols.map((x) => (
              <li key={x.v}><Link href={`/library/bihar/${x.v}`} prefetch={false}>
                <b>Том {x.v}</b>
                <span lang="ar">{volTheme(x)}</span>
                <small>{x.n} с.</small>
              </Link></li>
            ))}
          </ol>
          <p className="bh-credit"><a href={BIHAR.creditUrl} rel="noopener">{BIHAR.credit}</a></p>
        </section>
      </main>
      <Footer /><Scenes />
    </>
  );
}
