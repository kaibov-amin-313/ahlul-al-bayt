import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Dates from "@/components/Dates";
import Scenes from "@/components/Scenes";
import { glue, masumin } from "@/lib/masumin";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => masumin.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const it = masumin.find((x) => x.slug === slug);
  return { title: it?.name, description: it?.bio[0], alternates: { canonical: `/imams/${slug}` } };
}
export default async function Page({ params }: Props) {
  const { slug } = await params;
  const i = masumin.findIndex((x) => x.slug === slug);
  if (i < 0) notFound();
  const m = masumin[i], prev = masumin[i - 1], next = masumin[i + 1];
  return (
    <main id="main">
      <article>
        <header className="masum one" data-scene="imam">
          <div className="masum-in">
            <p className="masum-ar rise" lang="ar">{m.ar}</p>
            <h1 className="rise">{glue(m.name)}</h1>
            <p className="masum-t rise">{m.title}</p>
            <dl className="rise"><div><dt className="sr-only">Годы жизни</dt><dd>{m.years}</dd></div><div><dt className="sr-only">Место</dt><dd>{m.place}</dd></div></dl>
          </div>
        </header>
        <div className="bio" data-scene="bio">
          <div className="bio-text">{m.bio.map((p, k) => <p key={k} className="rise" dangerouslySetInnerHTML={{ __html: p }} />)}</div>
          <section className="rise" aria-labelledby="dates-h"><h2 id="dates-h">Памятные даты</h2><Dates keys={m.dates as (number | string)[][]} /><p className="hint">Даты зависят от наблюдения луны и могут отличаться на один день.</p></section>
        </div>
      </article>
      <nav className="turn" data-scene="imam" data-step={next ? i + 1 : i} aria-label="Соседние имена">
        {next ? <Link className="turn-next" href={`/imams/${next.slug}`}><span>Свет идёт дальше</span><b>{glue(next.name)}</b></Link>
              : <Link className="turn-next" href="/imams"><span>Путь пройден</span><b>Все имена</b></Link>}
        <div className="row">{prev && <Link className="btn" href={`/imams/${prev.slug}`}>{prev.name}</Link>}{next && <Link className="btn" href="/imams">Все имена</Link>}</div>
      </nav>
      <Scenes step={i} />
    </main>
  );
}
