// «Бихар аль-анвар» как источник отрывков для Haqq. В базу его не грузим (10 млн слов не помещаются в бесплатный Neon),
// поэтому отрывки берёт файловый поиск lib/bihar/search.ts по тем же ключевым словам, что и поиск в базе.
import type { Passage } from "@/lib/haqq/types";
import { OI_CREDIT } from "@/lib/haqq/openiti";
import { BIHAR } from "@/lib/bihar/info";
import { rankBihar } from "@/lib/bihar/search";

export function biharPassages(words: string[], categories: string[] | null, strict: boolean): Passage[] {
  // оценок достоверности у хадисов «Бихара» в тексте нет: при «только достоверные» его не берём, как и другие хадисы без оценок
  if (strict || (categories && !categories.includes("hadith"))) return [];
  return rankBihar(words).map(({ v, p, text }) => ({
    id: -(v * 100000 + p), ref: `т. ${v}, с. ${p}`, text_ar: text, text_ru: null, grade: null, grade_class: "none",
    url: `/library/bihar/${v}?p=${p}`, title: BIHAR.title, category: "hadith", author: "аль-Маджлиси",
    credit: OI_CREDIT.credit, credit_url: BIHAR.creditUrl, license: OI_CREDIT.license,
  }));
}
