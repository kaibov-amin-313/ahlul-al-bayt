// Единственный источник света на сайте. Секции задают цель, холст плавно к ней идёт.
// x, y — в долях высоты экрана от центра (y вверх), r — радиус розетки в тех же долях.
import { gate } from "./gate";

export type Light = {
  x: number; y: number; r: number;
  power: number;   // сила источника
  engrave: number; // видимость узора
  beam: number;    // сила луча
  angle: number;   // куда светит луч, радианы
  step: number;    // какой из 14 лепестков под лучом (дробное)
  lit: number;     // сколько лепестков уже зажжено
  veil: number;    // завеса Имама Махди
  red: number;     // можно ли лучу багроветь у Имама Хусейна: только там, где речь о нём
  wide: number;    // рассвет: свет растекается по горизонту
};

const base: Light = { x: 0, y: 0, r: 0.5, power: 1, engrave: 1, beam: 0, angle: Math.PI, step: 0, lit: 14, veil: 0, red: 0, wide: 0 };
export type Scene = "hero" | "word" | "path" | "day" | "index" | "end" | "list" | "imam" | "bio" | "month" | "shelf" | "read" | "lamp" | "ask" | "book" | "think";

export const target: Light = { ...base };
export const current: Light = { ...base, power: 0, engrave: 0, lit: 0 };

// положение солнца на дуге раздела «Намаз»; высота от -1 (ночь) до 1 (полдень)
export const sun = { x: 0, y: -0.2, alt: 0 };
let scene: Scene = "hero";
let step = 0;
let aimX = 0;
let aim = 0; // высота строки, к которой направлен луч в списке имён

export function layout() {
  const a = window.innerWidth / window.innerHeight;
  const narrow = a < 0.9;
  const scenes: Record<Exclude<Scene, "imam">, Partial<Light>> = {
    hero: narrow ? { x: 0, y: 0.17, r: 0.3 } : { x: Math.min(a * 0.22, 0.46), y: 0.03, r: 0.56 },
    word: narrow ? { x: 0, y: 0.34, r: 0.5, engrave: 0.9, power: 0.75 } : { x: 0, y: 0.5, r: 0.95, engrave: 0.9, power: 0.8 },
    path: narrow
      ? { x: 0, y: 0.23, r: 0.25, beam: 1, angle: -Math.PI / 2, power: 0.8 }
      : { x: a * 0.26, y: 0, r: 0.42, beam: 1, angle: Math.PI, power: 0.85 },
    day: { x: sun.x, y: sun.y, r: 0.42, engrave: 0.0, power: 0.62 + 0.3 * Math.max(0, sun.alt), wide: 0.35 + 0.5 * Math.max(0, sun.alt) },
    index: narrow ? { x: 0.16, y: 0.42, r: 0.5, engrave: 0.22, power: 0.35 } : { x: a * 0.47, y: 0.42, r: 0.95, engrave: 0.42, power: 0.5 },
    list: narrow
      ? { x: 0.3, y: aim, r: 0.2, beam: 0.9, power: 0.7 }
      : { x: a * 0.36, y: aim, r: 0.46, beam: 1, power: 0.85 },
    bio: narrow ? { x: 0, y: 0.5, r: 0.34, engrave: 0.6, power: 0.4 } : { x: a * 0.44, y: 0.2, r: 0.6, engrave: 0.8, power: 0.55 },
    month: narrow ? { x: 0, y: 0.5, r: 0.4, engrave: 0.4, power: 0.35 } : { x: -a * 0.5, y: 0.5, r: 0.8, engrave: 0.55, power: 0.5 },
    shelf: narrow ? { x: 0.1, y: 0.4, r: 0.34, power: 0.6 } : { x: a * 0.3, y: 0.1, r: 0.5, power: 0.75 },
    lamp: { x: aimX, y: aim, r: narrow ? 0.3 : 0.42, engrave: 0, power: 0.72 },
    // свет за книгой: переплёт стоит перед шамсой
    book: narrow ? { x: -0.1, y: 0.2, r: 0.26, power: 0.7 } : { x: -a * 0.5 + (a * 0.044 + 0.2), y: -0.03, r: 0.46, power: 0.85 },
    think: narrow ? { x: 0, y: 0.2, r: 0.28, beam: 0.9, power: 0.85, angle: -Math.PI / 2 } : { x: a * 0.24, y: 0, r: 0.44, beam: 1, power: 0.95 },
    ask: narrow ? { x: 0, y: 0.5, r: 0.36, engrave: 0.7, power: 0.5 } : { x: a * 0.46, y: -0.1, r: 0.62, engrave: 0.9, power: 0.6 },
    read: { x: 0, y: 0.56, r: narrow ? 0.3 : 0.5, engrave: 0.55, power: 0.42 },
    end: narrow ? { x: 0, y: 0.2, r: 0.24, power: 0.8 } : { x: 0, y: 0.17, r: 0.3, power: 0.85 },
  };
  Object.assign(target, base, scenes[scene === "imam" ? "path" : scene]);
  target.step = step;
  target.red = scene === "path" || scene === "imam" || scene === "list" ? 1 : 0;
  if (scene === "path" || scene === "imam" || scene === "list" || scene === "think") {
    target.lit = scene === "list" ? 14 : step + 1;
    // Двенадцатый Имам: свет не гаснет, он за завесой
    if (scene !== "list" && scene !== "think") target.veil = Math.max(0, Math.min(1, (step - 12.35) / 0.55));
  } else if (scene === "hero" || scene === "word") target.lit = scene === "hero" ? 14 : 0;
}

export function setSun(x: number, y: number, alt: number) {
  sun.x = x; sun.y = y; sun.alt = alt;
  if (scene === "day") layout();
}
export function setScene(next: Scene) { scene = next; layout(); }
export function setStep(next: number) { step = next; layout(); }

export function approach(dt: number, instant: boolean) {
  // под прелоадером свет уже стоит на месте, но не горит
  if (gate.closed) { Object.assign(current, target, { power: 0, engrave: 0, lit: 0 }); return; }
  const k = instant ? 1 : 1 - Math.exp(-dt * 2.6);
  const kStep = instant ? 1 : 1 - Math.exp(-dt * 5);
  for (const key of Object.keys(current) as (keyof Light)[]) {
    current[key] += (target[key] - current[key]) * (key === "step" || key === "lit" ? kStep : k);
  }
}
export function setAim(y: number, x = 0) { aim = y; aimX = x; layout(); }
