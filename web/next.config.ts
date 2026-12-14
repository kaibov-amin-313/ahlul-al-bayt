import type { NextConfig } from "next";
import fs from "node:fs";
import path from "node:path";

// Книги (PDF, ~450 МБ) лежат в корне репозитория в books/: при сборке их копирует в public/books скрипт "books".
// Если копии нет (локальный worktree без books/), PDF берём с действующего сайта.
const localBooks = fs.existsSync(path.resolve(__dirname, "public/books"));

const config: NextConfig = { turbopack: { root: path.resolve(__dirname) }, devIndicators: false, agentRules: false,
  // поиск по «Бихар аль-анвар» (и Haqq, который берёт из него отрывки) читает файлы томов с диска функции (их пишет scripts/bihar-build.mjs)
  outputFileTracingIncludes: { "/api/bihar/search": ["./bihar-search/**", "./public/bihar/v*.json"], "/api/haqq": ["./bihar-search/**", "./public/bihar/v*.json"], "/api/bihar/translate": ["./public/bihar/v*.json"] },
  rewrites: async () => (localBooks ? [] : [{ source: "/books/:path*", destination: "https://www.ahlul-al-bayt.org/books/:path*" }]),
  headers: async () => [
    { source: "/books/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400" }] },
    { source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ] },
  ] };
export default config;
