// Знаки в поле 104×104 с центром в нуле.
// Сайт: 14 лепестков шамсы. Тринадцать светятся, верхний только очерчен — свет за завесой. В центре источник.
// Haqq: буква Q. Её хвост — лепесток того же знака, в центре тот же источник.
export const N = 14;
const f = (n: number) => +n.toFixed(2);
export const petal = (r1: number, rs: number, r2: number, w: number) => `M0 ${-r1}L${w} ${-rs}L0 ${-r2}L${-w} ${-rs}Z`;
const arc = (r: number, a: number) => { const p = (d: number) => `${f(r * Math.cos((d * Math.PI) / 180))} ${f(r * Math.sin((d * Math.PI) / 180))}`; return `M${p(45 + a)}A${r} ${r} 0 1 1 ${p(45 - a)}`; };
export const SITE = { d: petal(16, 31, 50, 6.1), veil: petal(16, 31, 50, 6.1) + petal(22.5, 31.4, 42.5, 3.1), r: 10 };
export const SITE_SMALL = { d: petal(17, 33, 51, 7), veil: petal(17, 33, 51, 7.4) + petal(23, 33, 45, 4.2), r: 11.5 };
export const HAQQ = { ring: arc(34, 21), w: 6, tail: "M0 14L8.6 37L0 68L-8.6 37Z", r: 8.5 };
export const HAQQ_SMALL = { ring: arc(34, 25), w: 8.5, tail: "M0 14L10.5 37L0 68L-10.5 37Z", r: 9 };
export const turn = (i: number) => f((i * 360) / N);

export const siteSvg = (m = SITE) => Array.from({ length: N - 1 }, (_, i) => `<path d="${m.d}" transform="rotate(${turn(i + 1)})"/>`).join("") + `<path fill-rule="evenodd" d="${m.veil}"/><circle r="${m.r}"/>`;
export const haqqSvg = (m = HAQQ) => `<g transform="translate(-5 -5)"><path d="${m.ring}" fill="none" stroke="currentColor" stroke-width="${m.w}"/><circle r="${m.r}"/><path d="${m.tail}" transform="rotate(-45)"/></g>`;
