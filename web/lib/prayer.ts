export type Timings = Record<"Fajr" | "Sunrise" | "Dhuhr" | "Asr" | "Sunset" | "Maghrib" | "Isha" | "Midnight", string>;
export type Place = { name: string; lat: number; lon: number };
export const FARD = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export const NAMES = { Fajr: "Фаджр", Dhuhr: "Зухр", Asr: "Аср", Maghrib: "Магриб", Isha: "Иша" };
export const mins = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };

// часы выбранного города, а не посетителя
export function cityNow(tz: string) {
  const p: Record<string, number> = {};
  new Intl.DateTimeFormat("en-GB", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" })
    .formatToParts(new Date()).forEach((x) => { p[x.type] = Number(x.value); });
  return { sec: p.hour * 3600 + p.minute * 60 + p.second, date: `${p.day}-${p.month}-${p.year}`, utc: Date.UTC(p.year, p.month - 1, p.day) };
}

export async function load(place: Place) {
  // method=0 — джафаритский расчёт, school=0 — стандартный Аср
  const get = async (date: string) => {
    const r = await fetch(`https://api.aladhan.com/v1/timings/${date}?latitude=${place.lat}&longitude=${place.lon}&method=0&school=0`);
    if (!r.ok) throw new Error("aladhan " + r.status);
    return (await r.json()).data as { timings: Timings; meta: { timezone: string } };
  };
  const t = new Date(), local = `${t.getDate()}-${t.getMonth() + 1}-${t.getFullYear()}`;
  let data = await get(local);
  const tz = data.meta.timezone, { date } = cityNow(tz);
  if (date !== local) data = await get(date);
  return { timings: data.timings, tz, date };
}

export async function find(q: string): Promise<Place | null> {
  const r = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1&accept-language=ru`);
  const [x] = await r.json();
  return x ? { name: x.display_name.split(",")[0], lat: +x.lat, lon: +x.lon } : null;
}

// какой намаз следующий и сколько до него секунд
export function upcoming(t: Timings, sec: number) {
  const fajr = mins(t.Fajr), isha = mins(t.Isha) < fajr ? mins(t.Isha) + 1440 : mins(t.Isha);
  const at = (k: (typeof FARD)[number]) => (k === "Isha" ? isha : mins(t[k])) * 60;
  if (isha >= 1440 && sec < (isha - 1440) * 60) return { key: "Isha" as const, left: (isha - 1440) * 60 - sec };
  const key = FARD.find((k) => at(k) > sec);
  return key ? { key, left: at(key) - sec } : { key: "Fajr" as const, left: 86400 - sec + fajr * 60 };
}
