import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Ask from "@/components/haqq/Ask";
import Footer from "@/components/Footer";
import { haqqMode } from "@/lib/haqq/config";
export const metadata: Metadata = { title: "Haqq", description: "Вопросы об исламе с ответами из первоисточников и проверкой каждой цитаты." };
export default function Page() {
  if (haqqMode() === "off") notFound();
  return (<><main id="main"><Ask cats={["quran", "tafsir", "hadith", "nahj", "dua", "history", "fiqh", "kalam"]} /></main><Footer /></>);
}
