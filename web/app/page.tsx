import Day from "@/components/Day";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import Index from "@/components/Index";
import Motion from "@/components/Motion";
import Path from "@/components/Path";
import Word from "@/components/Word";

export default function Page() {
  return (
    <>
      <main id="main"><Hero /><Word /><Path /><Day /><Index /></main>
      <Footer />
      <Motion />
    </>
  );
}
