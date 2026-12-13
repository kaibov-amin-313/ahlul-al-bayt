import Link from "next/link";
import { haqqMode } from "@/lib/haqq/config";
import { haqqLink, nauhaLink, sections } from "@/lib/sections";
import { nauha } from "@/lib/nauha";
export default function Index() {
  return (
    <section className="index" data-scene="index" aria-labelledby="index-h">
      <h2 id="index-h">Куда ведёт свет</h2>
      <ul>{[...sections, ...(nauha.length ? [nauhaLink] : []), ...(haqqMode() === "off" ? [] : [haqqLink])].map((s) => <li key={s.name}><Link href={s.href}><span className="i-n">{s.name}</span><span className="i-t">{s.note}</span></Link></li>)}</ul>
    </section>
  );
}
