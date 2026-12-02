import Link from "next/link";
import { glue, masumin } from "@/lib/masumin";
export default function Path() {
  return (
    <section id="path" className="path" data-scene="path" aria-labelledby="path-h">
      <h2 id="path-h" className="sr-only">Четырнадцать Непорочных</h2>
      <ol>
        {masumin.map((m, i) => (
          <li key={i} className="masum" data-step={i}>
            <div className="masum-in">
              <p className="masum-ar" lang="ar">{m.ar}</p>
              <h3>{glue(m.name)}</h3>
              <p className="masum-t">{m.title}</p>
              <dl>
                <div><dt className="sr-only">Годы жизни</dt><dd>{m.years}</dd></div>
                <div><dt className="sr-only">Место</dt><dd>{m.place}</dd></div>
              </dl>
              <Link className="more" href={`/imams/${m.slug}`}>Читать<span className="sr-only">: {m.name}</span></Link>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
