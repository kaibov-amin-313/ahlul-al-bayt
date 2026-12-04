import type { NextConfig } from "next";
import path from "node:path";
const config: NextConfig = { turbopack: { root: path.resolve(__dirname) }, devIndicators: false, agentRules: false,
  // предпросмотр: сами PDF пока отдаёт действующий сайт; при запуске books/ переедет в public/
  rewrites: async () => [{ source: "/books/:path*", destination: "https://www.ahlul-al-bayt.org/books/:path*" }] };
export default config;
