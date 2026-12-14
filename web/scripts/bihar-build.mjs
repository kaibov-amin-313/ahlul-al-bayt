// «Бихар аль-анвар» для читалки /library/bihar: node scripts/bihar-build.mjs
// Скачивает закреплённую версию текста OpenITI и пишет:
//   public/bihar/v001.json … — текст тома по страницам (не в git, собирается при каждой сборке, ~55 МБ)
//   bihar-search/s001.json … — упрощённый текст для поиска (не в git; его читает /api/bihar/search, ~50 МБ)
//   data/bihar.json          — список томов с оглавлением (в git: по нему строятся страницы томов)
// Если тома уже собраны из той же версии текста, ничего не делает.
import fs from "node:fs";
import path from "node:path";
import { BIHAR_SRC, biharRawUrl, foldSearch, pageText, parseBihar, volumeToc } from "../lib/bihar/parse.mjs";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "public/bihar"), stamp = path.join(out, "commit.txt"), find = path.join(root, "bihar-search");
const index = path.join(root, "data/bihar.json");
const pad = (v) => String(v).padStart(3, "0");

export async function buildBihar({ raw, force = false } = {}) {
  if (!force && fs.existsSync(stamp) && fs.existsSync(find) && fs.readFileSync(stamp, "utf8").trim() === BIHAR_SRC.commit) return null;
  if (!raw) {
    const res = await fetch(biharRawUrl());
    if (!res.ok) throw new Error(`OpenITI ответил ${res.status}`);
    raw = await res.text();
  }
  const { vols, dropped } = parseBihar(raw);
  for (const d of [out, find]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }
  const list = [];
  for (const v of [...vols.keys()].sort((a, b) => a - b)) {
    const { pages } = vols.get(v);
    fs.writeFileSync(path.join(out, `v${pad(v)}.json`), JSON.stringify({ v, pages }));
    // страница на строку: номера страниц отдельно, текст одной строкой — поиск идёт регулярным выражением по всему тому
    fs.writeFileSync(path.join(find, `s${pad(v)}.json`), JSON.stringify({ v, p: pages.map((x) => x.p), t: pages.map((x) => foldSearch(pageText(x.b))).join("\n") }));
    list.push({ v, first: pages[0].p, last: pages[pages.length - 1].p, n: pages.length, toc: volumeToc(vols.get(v)) });
  }
  const json = JSON.stringify({ commit: BIHAR_SRC.commit, vols: list }, null, 0).replace(/\},\{"v"/g, '},\n{"v"');
  if (!fs.existsSync(index) || fs.readFileSync(index, "utf8") !== json) fs.writeFileSync(index, json);
  fs.writeFileSync(stamp, BIHAR_SRC.commit);
  return { vols: list.length, pages: list.reduce((s, x) => s + x.n, 0), dropped };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv.find((a) => a.startsWith("--file="))?.slice(7);
  try {
    const r = await buildBihar({ raw: file && fs.readFileSync(file, "utf8"), force: process.argv.includes("--force") });
    console.log(r ? `Бихар: ${r.vols} томов, ${r.pages} страниц, убрано пометок редактора: ${r.dropped}` : "Бихар: тома уже собраны");
  } catch (e) {
    // без сети сайт всё равно соберётся: страницы томов есть, читалка покажет, что текст не загрузился
    console.warn("Бихар: текст не собран —", e.message);
  }
}
