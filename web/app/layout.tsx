import type { Metadata, Viewport } from "next";
import { Amiri, Forum, Golos_Text } from "next/font/google";
import Header from "@/components/Header";
import LightCanvas from "@/components/LightCanvas";
import Widget from "@/components/haqq/Widget";
import { haqqMode } from "@/lib/haqq/config";
import Preloader from "@/components/Preloader";
import { HEAD } from "@/lib/gate";
import Smooth from "@/components/Smooth";
import Metrika from "@/components/Metrika";
import { nauha } from "@/lib/nauha";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const display = Forum({ subsets: ["latin", "cyrillic"], weight: "400", variable: "--f-display" });
const body = Golos_Text({ subsets: ["latin", "cyrillic"], variable: "--f-body" });
const arabic = Amiri({ subsets: ["arabic"], weight: ["400", "700"], variable: "--f-arabic" });

export const metadata: Metadata = {
  metadataBase: new URL("https://www.ahlul-al-bayt.org"),
  title: { default: "Ahlul al-Bayt", template: "%s — Ahlul al-Bayt" },
  description: "Ахль аль-Байт — семья Пророка ﷺ: жизнь четырнадцати Непорочных, дуа Кумайль, Тавассуль и другие молитвы с переводом и транскрипцией, время намаза по джафаритскому расчёту, шиитская библиотека на русском.",
  openGraph: { type: "website", locale: "ru_RU", siteName: "Ahlul al-Bayt" },
  twitter: { card: "summary_large_image" },
  // коды подтверждения из Google Search Console и Яндекс.Вебмастера (переменные окружения в Vercel)
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION,
    yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION,
  },
};
// Для поисковиков: что это за сайт, на каком языке
const SITE = { "@context": "https://schema.org", "@type": "WebSite", name: "Ahlul al-Bayt", alternateName: "Ахль аль-Байт", url: "https://www.ahlul-al-bayt.org", inLanguage: "ru",
  sameAs: ["https://instagram.com/ahlul_al_bayt"] };
export const viewport: Viewport = { themeColor: "#040906", colorScheme: "dark" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning className={`${display.variable} ${body.variable} ${arabic.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: HEAD }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE) }} />
      </head>
      <body>
        <Preloader />
        <LightCanvas />
        <Smooth />
        <Header haqq={haqqMode() !== "off"} nauha={nauha.length > 0} />
        {children}
        {haqqMode() !== "off" && <Widget />}
        <Analytics />
        <Metrika />
      </body>
    </html>
  );
}
