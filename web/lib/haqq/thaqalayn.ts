// Книги имамитского предания с thaqalayn.net (Stichting Thaqalayn, CC BY 4.0).
// Берём только арабский текст и оценки учёных. Английские переводы там чужие, их права фонду не принадлежат.
export const THAQ_API = "https://www.thaqalayn-api.net/api/v2/";
export const THAQ_CREDIT = { credit: "Thaqalayn (Stichting Thaqalayn)", credit_url: "https://thaqalayn.net", license: "Арабский текст — общественное достояние; оцифровка и оценки — Thaqalayn, CC BY 4.0 (creativecommons.org/licenses/by/4.0). Изменения: оставлен только арабский текст и оценки." };

// Не загружаем: книга о слабых передатчиках (не предание) и современный сборник с собственными правами составителя
export const SKIP = new Set(["Kitab-al-Duafa-Ghadairi", "Mujam-al-Ahadith-al-Mutabara-Muhsini"]);
const TITLES: [RegExp, string, string?][] = [
  [/^Al-Kafi-/, "Аль-Кафи", "аль-Кулейни"], [/^Man-La-Yahduruh/, "Ман ля йахдуруху аль-факих", "шейх ас-Садук"], [/^Tahdhib-al-Ahkam/, "Тахзиб аль-ахкам", "шейх ат-Туси"],
  [/^Uyun-akhbar/, "Уюн ахбар ар-Рида", "шейх ас-Садук"], [/^Al-Amali-Mufid/, "Аль-Амали", "шейх аль-Муфид"], [/^Al-Amali-Saduq/, "Аль-Амали", "шейх ас-Садук"],
  [/^Al-Imama/, "Аль-Имама ва-т-табсира", "Али ибн Бабавайх"], [/^Al-Khisal/, "Аль-Хисаль", "шейх ас-Садук"], [/^Al-Tawhid/, "Ат-Таухид", "шейх ас-Садук"],
  [/^Fadail-al-Ashhur/, "Фадаиль аль-ашхур ас-саляса", "шейх ас-Садук"], [/^Fadail-al-Shia/, "Фадаиль аш-шиа", "шейх ас-Садук"], [/^Kamal-al-Din/, "Камаль ад-дин", "шейх ас-Садук"],
  [/^Kamil-al-Ziyarat/, "Камиль аз-зиярат", "Ибн Кулавайх"], [/^Kitab-al-Ghayba-Numani/, "Китаб аль-гайба", "ан-Нумани"], [/^Kitab-al-Ghayba-Tusi/, "Китаб аль-гайба", "шейх ат-Туси"],
  [/^Kitab-al-Mumin/, "Китаб аль-мумин", "Хусейн ибн Саид аль-Ахвази"], [/^Kitab-al-Zuhd/, "Китаб аз-зухд", "Хусейн ибн Саид аль-Ахвази"], [/^Maani-al-Akhbar/, "Маани аль-ахбар", "шейх ас-Садук"],
  [/^Nahj-al-Balagha/, "Нахдж аль-Балага", "ас-Сайид ар-Ради"], [/^Risalat-al-Huquq/, "Рисалят аль-хукук", "Имам Саджад (а)"], [/^Sifat-al-Shia/, "Сифат аш-шиа", "шейх ас-Садук"],
  [/^Thawab-al-Amal/, "Саваб аль-амаль ва икаб аль-амаль", "шейх ас-Садук"],
];
export function bookInfo(b: { bookId: string; BookName?: string; volume?: number; idRangeMax?: number; idRangeMin?: number }) {
  const t = TITLES.find(([r]) => r.test(b.bookId));
  const multi = /Volume-\d/.test(b.bookId);
  return { slug: "thaq-" + b.bookId, title: (t?.[1] ?? b.BookName ?? b.bookId) + (multi ? `, т. ${b.volume}` : ""), author: t?.[2] ?? null, category: /^Nahj-al-Balagha/.test(b.bookId) ? "nahj" : "hadith" };
}

// Оценки. «Сильная» — хотя бы один учёный счёл хадис достоверным, хорошим, надёжным или равным им.
// Формулировки сверены с полным корпусом (2026-12-02): у аль-Маджлиси их больше трёхсот, многие с оговорками.
const GRADERS: Record<string, string> = { majlisi: "аль-Маджлиси", behbudi: "аль-Бехбуди", mohseni: "аль-Мухсини", ghaffari: "аль-Гаффари", najafi: "Хади ан-Наджафи" };
// оценка второго иснада или окончания («а его окончание мурсаль») к самому хадису не относится
const SECOND = /\s+و?(?:آخره|أخره|سنده الثاني|السند الثاني|الثاني|الخيران|الأخيران|السندان|بعده|آخر الباب)/;
const NONE = /لميخرجه|سكتعنه|كالسابق|كمامر|كماتقدم|السندكما|لميذكر|لميحقق|السندمشترك|بالسندالسابق|مثلالسند/;
const NOT = /غيرمعتبر|غيرصحيح/;
// оговорка учёного в пользу хадиса: «слабый по известному мнению, но надёжный у меня», «как достоверный», «не уступает достоверному»
const ACCEPT = /(?:معتبر|صحيح|حسن|معتمد|قوي)عند(?:ي|نا)|لكنه(?:معتبر|قوي)|لايضرعندي|كالصحيح|كالموثق|كالحسن|كالمتواتر|كالوثق|فيقوةالصحيح|قوةالصحيح|لايقصرعن|لاينقصعن|ينقصعنالصحيح|مراتبالصحة|حسنهالفضل|معتبر|معتمد|لابأس/;
const WEAK = /ضعيف|مجهول|مرسل|مرفوع|مقطوع|موقوف|مضمر|مختلففيه|متلففيه|فيهإرسال|ساقط/;
const STRONG = /صحيح|صحيحة|الصحة|حسن|موثق|موثوق|قوي/;
export function classify(raw: string): "strong" | "weak" | null {
  const g = raw.replace(/[\u06cc]/g, "\u064a").replace(/[\u0640\u064b-\u0652]/g, "").trim();
  if (!g) return null;
  const c = g.split(SECOND)[0].replace(/\s+/g, "");
  if (NONE.test(c)) return null;
  if (NOT.test(c)) return "weak";
  if (ACCEPT.test(c)) return "strong";
  if (WEAK.test(c)) return "weak";
  if (STRONG.test(c)) return "strong";
  return null;
}
type H = { id: number; arabicText?: string; chapter?: string; URL?: string; majlisiGrading?: string | null; behbudiGrading?: string | null; mohseniGrading?: string | null;
  gradingsFull?: { author?: { name_en?: string; name_ar?: string } | null; grade_ar?: string | null; grade_en?: string | null }[] | null };

export function grades(h: H) {
  const out = new Map<string, string>();
  for (const g of h.gradingsFull ?? []) {
    const who = g.author?.name_en ?? g.author?.name_ar ?? "";
    const k = Object.keys(GRADERS).find((x) => who.toLowerCase().includes(x)) ?? who;
    const v = (g.grade_ar || g.grade_en || "").trim();
    if (v && classify(v)) out.set(GRADERS[k] ?? k, v);
  }
  for (const k of Object.keys(GRADERS)) {
    const v = (h[`${k}Grading` as keyof H] as string | null | undefined)?.trim();
    if (v && classify(v) && !out.has(GRADERS[k])) out.set(GRADERS[k], v);
  }
  const list = [...out].map(([who, v]) => ({ who, v, c: classify(v)! }));
  const cls = list.some((x) => x.c === "strong") ? "strong" : list.length ? "weak" : "none";
  return { text: list.length ? list.map((x) => `${x.who}: ${x.v}`).join("; ") : null, cls };
}

// в нескольких книгах в текст попала разметка: убираем теги и HTML-сущности
const ENT: Record<string, string> = { nbsp: " ", amp: "&", quot: '"', lt: "<", gt: ">", "#39": "'" };
const clean = (s: string) => s.replace(/<[^>]*>/g, " ").replace(/&(#?\w+);/g, (m, e) => ENT[e] ?? (e.startsWith("#") ? String.fromCodePoint(+e.slice(1)) : m)).replace(/\s+/g, " ").trim();
const AR = /[ء-ي]/g;
export function thaqRows(book: { bookId: string; volume?: number }, hadiths: H[]) {
  const vol = /Volume-\d/.test(book.bookId) ? `т. ${book.volume}, ` : "";
  return hadiths
    .filter((h) => (clean(h.arabicText ?? "").match(AR)?.length ?? 0) >= 8)
    .map((h) => { const g = grades(h); return { ref: `${vol}№ ${h.id}`, ord: h.id, ar: clean(h.arabicText!), grade: g.text, grade_class: g.cls, url: h.URL ?? null }; });
}
