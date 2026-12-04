// Перенесено из js/calendar.js: события по хиджре и таблица начал месяцев.
type Ev = { d: number | "last"; name: string; type: "birth" | "death" | "feast" | "other" };
const EVENTS: Record<number, Ev[]> = {
    1: [ // Мухаррам
      { d:1, name:"Первый день месяца Мухаррам", type:"other" },
      { d:9, name:"Тасуа", type:"other" },
      { d:10, name:"Ашура — день скорби", type:"death" },
      { d:12, name:"Мученическая смерть Имама Саджада (а)", type:"death" },
      { d:25, name:"Мученическая смерть Имама Зейн аль-Абидина (а)", type:"death" },
    ],
    2: [ // Сафар
      { d:7, name:"Мученическая смерть Имама Хасана (а)", type:"death" },
      { d:20, name:"Арбаин Имама Хусейна (а)", type:"other" },
      { d:28, name:"Смерть Пророка Мухаммада (с) и Имама Хасана (а)", type:"death" },
      { d:"last", name:"Мученическая смерть Имама Резы (а)", type:"death" },
    ],
    3: [ // Раби аль-Авваль
      { d:8, name:"Мученическая смерть Имама Хасана Аскари (а)", type:"death" },
      { d:12, name:"Начало Недели единства — Мавлид", type:"feast" },
      { d:17, name:"Рождение Пророка Мухаммада (с) и Имама Джафара Садыка (а)", type:"birth" },
    ],
    4: [ // Раби ас-Сани
      { d:8, name:"Рождение Имама Хасана Аскари (а)", type:"birth" },
      { d:10, name:"Смерть Хазрата Масумы (с.а.)", type:"death" },
    ],
    5: [ // Джумада аль-Авваль
      { d:5, name:"Рождение Хазрата Зейнаб (с.а.)", type:"birth" },
      { d:13, name:"Мученическая смерть Хазрата Фатимы Захры (с.а.)", type:"death" },
    ],
    6: [ // Джумада ас-Сани
      { d:3, name:"Мученическая смерть Хазрата Фатимы Захры (с.а.)", type:"death" },
      { d:20, name:"Рождение Хазрата Фатимы Захры (с.а.)", type:"birth" },
    ],
    7: [ // Раджаб
      { d:1, name:"Рождение Имама Мухаммада Бакира (а)", type:"birth" },
      { d:3, name:"Мученическая смерть Имама Али аль-Хади (а)", type:"death" },
      { d:10, name:"Рождение Имама Джавада (а)", type:"birth" },
      { d:13, name:"Рождение Имама Али (а)", type:"birth" },
      { d:15, name:"Смерть Хазрата Зейнаб (с.а.)", type:"death" },
      { d:25, name:"Мученическая смерть Имама Мусы Казима (а)", type:"death" },
      { d:27, name:"Мабас — начало пророческой миссии Пророка", type:"feast" },
    ],
    8: [ // Шаабан
      { d:3, name:"Рождение Имама Хусейна (а)", type:"birth" },
      { d:4, name:"Рождение Хазрата Аббаса (а)", type:"birth" },
      { d:5, name:"Рождение Имама Саджада (а)", type:"birth" },
      { d:11, name:"Рождение Али Акбара (а)", type:"birth" },
      { d:15, name:"Рождение Имама Махди (а)", type:"birth" },
    ],
    9: [ // Рамадан
      { d:1, name:"Начало Рамадана (по наблюдению луны)", type:"feast" },
      { d:10, name:"Смерть Хазрата Хадиджи (с.а.)", type:"death" },
      { d:15, name:"Рождение Имама Хасана (а)", type:"birth" },
      { d:18, name:"Первая Ночь Кадр", type:"feast" },
      { d:20, name:"Вторая Ночь Кадр", type:"feast" },
      { d:21, name:"Мученическая смерть Имама Али (а)", type:"death" },
      { d:22, name:"Третья Ночь Кадр", type:"feast" },
    ],
    10: [ // Шавваль
      { d:1, name:"Ид аль-Фитр — Ураза-байрам", type:"feast" },
      { d:25, name:"Мученическая смерть Имама Джафара Садыка (а)", type:"death" },
    ],
    11: [ // Зуль-Каъда
      { d:1, name:"Рождение Хазрата Масумы (с.а.)", type:"birth" },
      { d:11, name:"Рождение Имама Али ар-Риды (а)", type:"birth" },
      { d:"last", name:"Мученическая смерть Имама Мухаммада Таки (а)", type:"death" },
    ],
    12: [ // Зуль-Хиджа
      { d:1, name:"Бракосочетание Имама Али (а) и Фатимы Захры (с.а.)", type:"feast" },
      { d:2, name:"Годовщина мученичества Хазрата Фатимы Захры (с.а.)", type:"death" },
      { d:7, name:"Мученическая смерть Имама Мухаммада Бакира (а)", type:"death" },
      { d:9, name:"День Арафа", type:"feast" },
      { d:10, name:"Курбан-байрам — Ид аль-Адха", type:"feast" },
      { d:15, name:"Рождение Имама Али ан-Наки (а)", type:"birth" },
      { d:18, name:"Гадир Хум", type:"feast" },
      { d:20, name:"Рождение Имама Мусы Казима (а)", type:"birth" },
    ],
  };

const MONTH_STARTS = ([
    [1447, 6, "2025-11-22"],
    [1447, 7, "2025-12-22"],
    [1447, 8, "2026-01-21"],
    [1447, 9, "2026-02-19"],
    [1447, 10, "2026-03-21"],
    [1447, 11, "2026-04-19"],
    [1447, 12, "2026-05-18"],
    [1448, 1, "2026-06-16"],
    [1448, 2, "2026-07-16"],
    [1448, 3, "2026-08-14"],
    [1448, 4, "2026-09-13"],
    [1448, 5, "2026-10-12"],
    [1448, 6, "2026-11-11"],
    [1448, 7, "2026-12-11"],
    [1448, 8, "2027-01-09"],
] as [number, number, string][]).map(([y, m, iso]) => ({ y, m, t: Date.parse(iso + "T00:00:00Z") }));

const DAY = 86400000;
const fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" });
const supported = fmt.resolvedOptions().calendar === "islamic-umalqura";
export const MONTHS = ["Мухаррам", "Сафар", "Раби аль-Авваль", "Раби ас-Сани", "Джумада аль-Авваль", "Джумада ас-Сани", "Раджаб", "Шаабан", "Рамадан", "Шавваль", "Зуль-Каъда", "Зуль-Хиджа"];

export function toHijri(t: number): { y: number; m: number; d: number } | null {
  const last = MONTH_STARTS.length - 1;
  if (t >= MONTH_STARTS[0].t && t < MONTH_STARTS[last].t) {
    let i = last - 1;
    while (MONTH_STARTS[i].t > t) i--;
    return { y: MONTH_STARTS[i].y, m: MONTH_STARTS[i].m, d: Math.round((t - MONTH_STARTS[i].t) / DAY) + 1 };
  }
  if (!supported) return null;
  const p: Record<string, number> = {};
  fmt.formatToParts(t).forEach((x) => { p[x.type] = parseInt(x.value, 10); });
  return { y: p.year, m: p.month, d: p.day };
}

export function eventsOn(t: number) {
  const h = toHijri(t);
  if (!h) return [];
  const isLast = toHijri(t + DAY)?.d === 1;
  return (EVENTS[h.m] ?? []).filter((e) => e.d === h.d || (e.d === "last" && isLast)).map((e) => ({ ...e, m: h.m, h }));
}

// t — полночь UTC нужной даты
export function nextEvents(t: number, count: number) {
  const out: { t: number; inDays: number; name: string }[] = [];
  for (let i = 0; i < 120 && out.length < count; i++) for (const e of eventsOn(t + i * DAY)) out.push({ t: t + i * DAY, inDays: i, name: e.name });
  return out.slice(0, count);
}

export const TYPES = { birth: "Рождение", death: "Мученичество или смерть", feast: "Праздник", other: "Событие" } as const;

// ближайшие наступления указанных дат хиджры
export function nextOf(t: number, keys: (number | string)[][]) {
  const out: { t: number; inDays: number; name: string }[] = [];
  for (let i = 0; i < 360; i++) for (const e of eventsOn(t + i * DAY)) {
    if (keys.some(([m, d]) => m === e.m && d === e.d) && !out.some((o) => o.name === e.name)) out.push({ t: t + i * DAY, inDays: i, name: e.name });
  }
  return out;
}
export const todayUTC = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
export const dateRu = (t: number, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" }) => new Date(t).toLocaleDateString("ru-RU", { ...o, timeZone: "UTC" });
