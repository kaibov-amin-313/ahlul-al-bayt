import type { Metadata, Viewport } from "next";
import { Amiri, Forum, Golos_Text } from "next/font/google";
import Header from "@/components/Header";
import LightCanvas from "@/components/LightCanvas";
import Widget from "@/components/haqq/Widget";
import { haqqMode } from "@/lib/haqq/config";
import Preloader from "@/components/Preloader";
import { HEAD } from "@/lib/gate";
import Smooth from "@/components/Smooth";
import "./globals.css";

const display = Forum({ subsets: ["latin", "cyrillic"], weight: "400", variable: "--f-display" });
const body = Golos_Text({ subsets: ["latin", "cyrillic"], variable: "--f-body" });
const arabic = Amiri({ subsets: ["arabic"], weight: ["400", "700"], variable: "--f-arabic" });

export const metadata: Metadata = {
  metadataBase: new URL("https://www.ahlul-al-bayt.org"),
  title: { default: "Ahlul al-Bayt", template: "%s — Ahlul al-Bayt" },
  description: "Сокровищница знаний о семье Пророка: двенадцать имамов, молитвы, время намаза, библиотека.",
  openGraph: { type: "website", locale: "ru_RU", siteName: "Ahlul al-Bayt" },
  twitter: { card: "summary_large_image" },
  robots: { index: false }, // предпросмотр; убрать при запуске
};
export const viewport: Viewport = { themeColor: "#040906", colorScheme: "dark" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning className={`${display.variable} ${body.variable} ${arabic.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: HEAD }} /></head>
      <body>
        <Preloader />
        <LightCanvas />
        <Smooth />
        <Header haqq={haqqMode() !== "off"} />
        {children}
        {haqqMode() !== "off" && <Widget />}
      </body>
    </html>
  );
}
