// Классические книги из корпуса OpenITI (CC BY-NC-SA 4.0, сайт некоммерческий).
// Файл в разметке OpenITI mARkdown превращаем в отрывки по 180–400 слов со ссылкой «т. N, с. M».
// Современные предисловия и приложения издателей в корпус не попадают: на них у редакторов свои права.

export const OI_CREDIT = {
  credit: "OpenITI (Open Islamicate Texts Initiative)",
  credit_url: "https://openiti.org",
  license: "Арабский текст — общественное достояние; оцифровка — OpenITI, CC BY-NC-SA 4.0 (creativecommons.org/licenses/by-nc-sa/4.0). Изменения: убраны разметка, номера сносок и предисловия издателей, текст разбит на отрывки.",
};

export type OiBook = {
  key: string; title: string; author: string; category: string;
  openiti: { uri: string; url: string };
  start?: string; end?: string; volumes?: [number, number];
};
export type OiRow = { ref: string; ord: number; ar: string };
export type OiStats = { pages: number; dropped: number; words: number };

const PAGE = /PageV(\w{2})P(\d+)/g;
// Страницы с такими приметами — выходные данные, оглавления и предисловия современных изданий
const PUBLISHER = /حقوق الطبع|الحقوق محفوظة|ISBN|ردمك|تلفن|الهاتف|تلفاكس|فاكس|ص\.? ?ب\.? ?:? ?\d|الطبعة (?:الأولى|الثانية|الثالثة|الرابعة|الخامسة)|المطبعة|مطبعة|عدد الصفحة|مشخصات|الكمية: ?\d|السعر: ?\d|صورة الص[فح]+ة (?:الأولى|الأخيرة)|مقدمة المحقق|صححه وعلق عليه|عني بنشره|منشورات|مقدمة التحقيق|منهج التحقيق|عملنا في الكتاب|[12]\d{3} ?م(?![ء-ي])|1[34]\d\d ?ه‍?\.? ?ش|\b14\d\d ?ه/;
const MIN = 180, MAX = 400;

type Seg = { text: string; mark: number; head: boolean; editor: boolean };

const words = (s: string) => (s.match(/\S+/g) ?? []).length;
export function cleanOi(s: string) {
  return s
    .replace(/&lt;.*?&gt;/g, " ")
    .replace(/<\/?(?:a|span)\b[^>]*>/g, "")                    // ссылки на аяты и книги: тег убираем, текст оставляем
    .replace(/&(?:amp|quot|nbsp|#\d+);/g, " ")
    .replace(/\|?(?:PARATEXT|EDITOR)\||\[INTRODUCTION\]/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)|\[empty\]|\bAUTO\b/g, " ")      // картинки, пустые абзацы, автозаголовки
    .replace(/\bms\d+\b|NoteV ?(?:\w{2}P[\d٠-٩]+N[\d٠-٩]+)?/g, " ") // вехи и метки сносок
    .replace(/@[A-Z]+\d*@?|\$[A-Z]+\$/g, " ")
    .replace(/\([\d٠-٩]{1,3}\)/g, " ")              // номера сносок
    .replace(/^[#|$\s]+/, "")
    .replace(/[ \t ]+/g, " ")
    .replace(/ ([،.:؛؟!)\]])/g, "$1")
    .trim();
}

export function oiRows(raw: string, book: Pick<OiBook, "start" | "end" | "volumes">): { rows: OiRow[]; stats: OiStats } {
  // Сноски редакторов OpenITI собирает в раздел «#####ENDNOTES#» в конце файла — его не берём
  const body = (raw.split("#META#Header#End#")[1] ?? raw).split(/^#####ENDNOTES#/m)[0].replace(/\r/g, "").replace(/\n~~/g, " ");
  // Метка страницы в OpenITI обычно ставится в конце страницы, но часть файлов ставит её в начале
  const before = body.slice(0, body.search(PAGE) < 0 ? body.length : body.search(PAGE));
  const atStart = !/[ء-ي]/.test(before.replace(/^###.*$/gm, ""));

  const marks: [string, number][] = [];
  const segs: Seg[] = [];
  let editor = false;
  for (const line of body.split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#META")) continue;
    const head = /^### \|/.test(t);
    if (head) editor = /\|EDITOR\|/.test(t);
    // «### $» в OpenITI — начало записи (хадиса, биографии); это обычный текст
    const parts = t.split(/(PageV\w{2}P\d+)/);
    parts.forEach((p, i) => {
      if (i % 2) { const m = /PageV(\w{2})P(\d+)/.exec(p)!; marks.push([m[1], +m[2]]); return; }
      const text = cleanOi(head ? p.replace(/^### \|+/, "") : p);
      // без арабских букв (номер изречения вместо заголовка «### ||| 474», служебные строки) и остатки HTML не берём
      // латиница в классическом тексте — примечание современного редактора («Physics D. Halliday»)
      if (!/[ء-ي]/.test(text) || /^EDITOR\b/.test(text) || /<\/?[a-z]+[ >]/i.test(text) || /[A-Za-z]{3,}.*[A-Za-z]{3,}/.test(text)) return;
      segs.push({ text, mark: marks.length, head: head && i === 0, editor });
    });
  }
  const pageOf = (s: Seg) => {
    const i = atStart ? s.mark - 1 : s.mark;
    return marks[Math.max(0, Math.min(marks.length - 1, i))] ?? ["00", 0];
  };

  // Где начинается и кончается сам автор
  let from = 0, to = segs.length;
  if (book.start) {
    const i = segs.findIndex((s) => s.text.includes(book.start!));
    if (i < 0) throw new Error(`начало «${book.start}» не найдено`);
    from = i; segs[i] = { ...segs[i], text: segs[i].text.slice(segs[i].text.indexOf(book.start)) };
  }
  if (book.end) {
    const i = segs.findIndex((s, k) => k >= from && s.text.includes(book.end!));
    if (i < 0) throw new Error(`конец «${book.end}» не найден`);
    const head = segs[i].text.slice(0, segs[i].text.indexOf(book.end)).trim();
    if (head) { segs[i] = { ...segs[i], text: head }; to = i + 1; } else to = i;
  }

  // Страницы современного издания: выходные данные, оглавления, предисловия с пагинацией «0M»
  const pageText = new Map<string, string>();
  for (const s of segs) { const [v, p] = pageOf(s); const k = v + ":" + p; pageText.set(k, (pageText.get(k) ?? "") + " " + s.text); }
  const bad = new Set([...pageText].filter(([k, t]) => k.startsWith("0M") || PUBLISHER.test(t)).map(([k]) => k));

  const rows: OiRow[] = [], used = new Map<string, number>();
  let buf: Seg[] = [], total = 0;
  const vol = (v: string) => (/^\d+$/.test(v) ? +v : 0);
  const refOf = (a: [string, number], b: [string, number]) => {
    const pages = a[1] === b[1] ? `с. ${a[1]}` : `с. ${a[1]}–${b[1]}`;
    return vol(a[0]) ? `т. ${vol(a[0])}, ${pages}` : pages;
  };
  const flush = () => {
    if (!buf.length) return;
    const text = buf.map((s) => s.text).join("\n");
    const n = words(text);
    if (n >= 8) {
      let ref = refOf(pageOf(buf[0]), pageOf(buf[buf.length - 1]));
      const k = (used.get(ref) ?? 0) + 1; used.set(ref, k);
      if (k > 1) ref += ` (${k})`;
      rows.push({ ref, ord: rows.length, ar: text });
      total += n;
    }
    buf = [];
  };
  let size = 0, lastVol = "";
  // если метки стоят в конце страниц, текст после последней — приложения издателя (сноски, указатели)
  if (!atStart && marks.length) while (to > from && segs[to - 1].mark >= marks.length) to--;
  for (let i = from; i < to; i++) {
    const s = segs[i], [v, p] = pageOf(s);
    if (s.editor || bad.has(v + ":" + p)) continue;
    if (book.volumes && (vol(v) < book.volumes[0] || vol(v) > book.volumes[1])) continue;
    if (v !== lastVol || (s.head && size >= 40)) { flush(); size = 0; }
    lastVol = v;
    // слишком длинный абзац режем по концу предложения
    for (const piece of splitLong(s.text)) {
      const n = words(piece);
      if (size && size + n > MAX) { flush(); size = 0; }
      buf.push({ ...s, text: piece }); size += n;
      if (size >= MIN && !s.head) { flush(); size = 0; }
    }
  }
  flush();
  return { rows, stats: { pages: pageText.size, dropped: bad.size, words: total } };
}

function splitLong(text: string): string[] {
  if (words(text) <= MAX) return [text];
  const out: string[] = [];
  let cur = "";
  for (const sentence of text.split(/(?<=[.؟!:])\s+/)) {
    if (cur && words(cur) + words(sentence) > 300) { out.push(cur); cur = ""; }
    cur = cur ? cur + " " + sentence : sentence;
    while (words(cur) > MAX) { const w = cur.split(/\s+/); out.push(w.slice(0, 300).join(" ")); cur = w.slice(300).join(" "); }
  }
  if (cur) out.push(cur);
  return out;
}
