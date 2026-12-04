import type { Metadata } from "next";
import Footer from "@/components/Footer";
import Names from "@/components/Names";
import Scenes from "@/components/Scenes";
import { masumin } from "@/lib/masumin";
export const metadata: Metadata = { title: "Четырнадцать Непорочных" };
export default function Page() {
  return (
    <>
      <main id="main">
        <section className="listing" data-scene="list">
          <h1>Четырнадцать Непорочных</h1>
          <Names list={masumin.map(({ slug, name, ar, title }) => ({ slug, name, ar, title }))} />
        </section>
      </main>
      <Footer /><Scenes />
    </>
  );
}
