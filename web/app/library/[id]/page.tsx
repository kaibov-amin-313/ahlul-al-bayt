import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Binding from "@/components/Binding";
import Footer from "@/components/Footer";
import PdfReader from "@/components/PdfReader";
import Scenes from "@/components/Scenes";
import { glue } from "@/lib/masumin";
import { books, HTML_LANG, LANGS, pagesRu, THEMES } from "@/lib/books";
type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => books.map(({ id }) => ({ id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params, b = books.find((x) => x.id === id);
  return { title: b?.title, description: b && `${THEMES[b.theme]}. ${LANGS[b.lang]} язык, ${pagesRu(b.pages)}. Читать онлайн.`, alternates: { canonical: `/library/${id}` } };
}
export default async function Page({ params }: Props) {
  const { id } = await params, b = books.find((x) => x.id === id);
  if (!b) notFound();
  return (
    <>
      <main id="main">
        <header className="book-head" data-scene="book">
          <div className="book-cover"><Binding book={b} /></div>
          <div>
            <h1 lang={HTML_LANG[b.lang]}>{glue(b.title)}</h1>
            <dl>
              {b.by && <div><dt>Автор</dt><dd>{b.by}</dd></div>}
              {b.tr && <div><dt>Перевод</dt><dd>{b.tr}</dd></div>}
              <div><dt>Тема</dt><dd><Link href={`/library?lang=all&theme=${b.theme}`}>{THEMES[b.theme]}</Link></dd></div>
              <div><dt>Язык</dt><dd>{LANGS[b.lang]}</dd></div>
              <div><dt>Объём</dt><dd>{pagesRu(b.pages)}, {String(b.mb).replace(".", ",")} МБ</dd></div>
            </dl>
            <div className="row"><a className="btn full" href="#read">Читать</a><a className="btn" href={b.file} download>Скачать PDF</a></div>
          </div>
        </header>
        <div id="read" data-scene="read"><PdfReader id={b.id} file={b.file} title={b.title} pages={b.pages} /></div>
      </main>
      <Footer /><Scenes />
    </>
  );
}
