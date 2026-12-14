import type { MetadataRoute } from "next";
import { vols as bihar } from "@/lib/bihar/info";
import { books } from "@/lib/books";
import { listed } from "@/lib/duas";
import { haqqMode } from "@/lib/haqq/config";
import { masumin } from "@/lib/masumin";
import { nauha } from "@/lib/nauha";

// Карта сайта для Google и Яндекса: все страницы, которые стоит показывать в поиске
const BASE = "https://www.ahlul-al-bayt.org";

export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly" = "monthly") => ({ url: BASE + path, priority, changeFrequency });
  return [
    page("", 1, "weekly"),
    page("/namaz", 0.9, "daily"),
    page("/dua", 0.9, "weekly"),
    page("/imams", 0.9),
    page("/library", 0.8, "weekly"),
    page("/questions", 0.7),
    ...(haqqMode() !== "off" ? [page("/haqq", 0.7)] : []),
    ...(nauha.length ? [page("/nauha", 0.8, "weekly")] : []),
    ...listed.map(([slug]) => page(`/dua/${slug}`, 0.8)),
    ...masumin.map((m) => page(`/imams/${m.slug}`, 0.8)),
    ...nauha.map((n) => page(`/nauha/${n.slug}`, 0.7)),
    ...books.map((b) => page(`/library/${b.id}`, 0.5)),
    page("/library/bihar", 0.7),
    ...bihar.map((x) => page(`/library/bihar/${x.v}`, 0.4)),
  ];
}
