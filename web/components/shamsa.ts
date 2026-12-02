// Шамса на 14 лепестков: классическая розетка гириха, вырезанная в стене, со стёклами.
// RGB — цвет стекла (что пропускает свет), A — блик на кромке резьбы.
export const EXT = 1.22; // половина стороны текстуры в радиусах розетки
const N = 14, A = (Math.PI * 2) / N;

type Cv = HTMLCanvasElement | OffscreenCanvas;
const dom = (n: number): Cv => { const c = document.createElement("canvas"); c.width = c.height = n; return c; };
export function drawShamsa(size: number, make: (n: number) => Cv = dom) {
  const S = size / 2 / EXT;
  const layer = () => {
    const c = make(size);
    const x = c.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
    x.translate(size / 2, size / 2); x.scale(S, -S);
    x.lineJoin = "miter"; x.miterLimit = 6;
    return [c, x] as const;
  };
  const [, g] = layer(), [, k] = layer(), [, e] = layer();
  type P = [number, number];
  const pol = (r: number, a: number): P => [r * Math.cos(a), r * Math.sin(a)];
  const turn = ([x, y]: P, a: number): P => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const trace = (c: CanvasRenderingContext2D, pts: P[]) => {
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
  };
  const cells: { pts: P[]; w: number }[] = [];
  const cell = (pts: P[], color: string, w = 0.02) => { trace(g, pts); g.fillStyle = color; g.fill(); cells.push({ pts, w }); };

  const amber = "#f5a53c", honey = "#ffcf7a", emerald = "#1c7f60", teal = "#12594f", deep = "#0e4a3d", milk = "#fff0cf", wine = "#5d3a1c";
  const rs = 0.36, ri = 0.262, hw = rs * Math.sin(A / 2), sh = 0.705, tip = 0.875;
  // точка, где продолжения вершин соседних лепестков встречаются на оси между ними
  const t = (Math.tan(A / 2) * tip) / (hw + Math.tan(A / 2) * (tip - sh));
  const meet: P = [tip - (tip - sh) * t, hw * t];

  // сердце: звезда и кольцо малых лепестков
  const heart: P[] = [];
  for (let i = 0; i < N; i++) { heart.push(pol(ri, i * A), pol(rs, (i + 0.5) * A)); }
  const inner: P[] = [];
  for (let i = 0; i < N; i++) { inner.push(pol(0.105, i * A), pol(0.168, (i + 0.5) * A)); }

  for (let i = 0; i < N; i++) {
    const a = i * A, T = (p: number[]) => turn(p as P, a), M = ([x, y]: number[]): P => [x, -y];
    const star = pol(rs, A / 2), mid = (r: number) => pol(r, A / 2);
    const s: P = [sh, hw];
    // малые лепестки сердца
    cell([pol(0.168, -A / 2), pol(0.105, 0), pol(0.168, A / 2), pol(0.232, A / 2), pol(ri, 0), pol(0.232, -A / 2)].map(T), milk, 0.011);
    cell([pol(0.232, A / 2), pol(ri, 0), star, pol(ri, A)].map(T), amber, 0.011);
    // большой лепесток, разделённый сердечником
    cell([pol(ri, 0), star, s, [tip, 0], M(s), M(star)].map(T), amber, 0.024);
    // стрела между лепестками
    cell([star, s, meet, turn(M(s), A)].map(T), teal, 0.018);
    // воздушный змей и внешние звёзды
    cell([meet, s, [tip, 0], mid(0.93), turn([tip, 0], A), turn(M(s), A)].map(T), emerald, 0.02);
    cell([[tip, 0], mid(0.93), pol(1.0, A / 2), pol(1.0, A / 4), pol(1, 0)].map(T), wine, 0.016);
    cell([[tip, 0], mid(0.93), pol(1.0, A / 2), pol(1.0, A / 4), pol(1, 0)].map(M).map(T), wine, 0.016);
    // бусины по краю
    for (let j = 0; j < 4; j++) {
      const b = (j + 0.5) * (A / 4), h = A / 8;
      cell([pol(1.035, b - h), pol(1.085, b), pol(1.035, b + h), pol(1.0, b)].map(T), j % 2 ? honey : emerald, 0.009);
    }
    // внешний венец арок
    for (let j = 0; j < 2; j++) {
      const b = (j + 0.5) * (A / 2), h = A / 4.6;
      cell([pol(1.07, b - h * 0.95), pol(1.125, b - h * 0.95), pol(1.205, b), pol(1.125, b + h * 0.95), pol(1.07, b + h * 0.95), pol(1.095, b)].map(T), j ? deep : teal, 0.012);
    }
  }
  // второй ярус резьбы: сердечники лепестков, звёзды, разделённые поля
  const starAt = (r: number, ang: number, n: number, ro: number, rin: number, phase = 0): P[] => {
    const [cx, cy] = pol(r, ang), out: P[] = [];
    for (let j = 0; j < n * 2; j++) { const q = pol(j % 2 ? rin : ro, (j * Math.PI) / n + ang + phase); out.push([cx + q[0], cy + q[1]]); }
    return out;
  };
  const lead = (a: P, b: P, w: number) => cells.push({ pts: [a, b], w });
  for (let i = 0; i < N; i++) {
    const a = i * A, T = (p: number[]) => turn(p as P, a), m = a + A / 2;
    const d: P[] = [[0.385, 0], [0.54, hw * 0.5], [0.765, 0], [0.54, -hw * 0.5]];
    cell(d.map(T), honey, 0.011);
    cell([[0.45, 0], [0.54, hw * 0.2], [0.65, 0], [0.54, -hw * 0.2]].map((p) => T(p as P)), milk, 0.007);
    for (const y of [hw, -hw]) { lead(T([0.54, y * 0.5]), T([0.54, y]), 0.009); lead(T([0.765, 0]), T([tip, 0]), 0.009); lead(T([ri, 0]), T([0.385, 0]), 0.009); }
    // десятиконечная звезда в большом поле между вершинами
    const c = 0.79, o = starAt(c, m, 10, 0.079, 0.056);
    for (let j = 0; j < 10; j++) { const q = o[j * 2], cc = pol(c, m); const far: P = [cc[0] + (q[0] - cc[0]) * 1.32, cc[1] + (q[1] - cc[1]) * 1.32]; lead(q, far, 0.007); }
    cell(o, amber, 0.01);
    cell(starAt(c, m, 10, 0.045, 0.031, Math.PI / 10), honey, 0.006);
    cell(starAt(c, m, 10, 0.018, 0.016), milk, 0.005);
    lead(pol(c + 0.079, m), pol(0.93, m), 0.009); lead(pol(meet[0] ? Math.hypot(...meet) : 0.6, m), pol(c - 0.079, m), 0.009);
    cell(starAt(0.515, m, 4, 0.03, 0.013), honey, 0.006);
    cell(starAt(0.955, m, 8, 0.026, 0.018), honey, 0.006);
    cell(starAt(0.955, a, 8, 0.03, 0.02), amber, 0.006);
  }
  cell(heart, "#00000000", 0.016); cell(inner, "#00000000", 0.011);
  // окно источника
  g.globalCompositeOperation = "source-over";
  trace(g, inner); g.fillStyle = milk; g.fill();

  for (const { pts, w } of cells) {
    trace(k, pts); k.strokeStyle = "#000"; k.lineWidth = w; k.stroke();
    trace(e, pts); e.strokeStyle = "#fff"; e.lineWidth = w + 0.0035; e.stroke();
  }
  e.globalCompositeOperation = "destination-out";
  for (const { pts, w } of cells) { trace(e, pts); e.lineWidth = Math.max(0.003, w - 0.0025); e.stroke(); }
  // тонкая жилка посередине резьбы
  e.globalCompositeOperation = "source-over";
  for (const { pts, w } of cells) if (w > 0.0155) { trace(e, pts); e.strokeStyle = "rgba(255,255,255,.38)"; e.lineWidth = 0.0022; e.stroke(); }

  const G = g.getImageData(0, 0, size, size).data, K = k.getImageData(0, 0, size, size).data, E = e.getImageData(0, 0, size, size).data;
  const out = new Uint8Array(size * size * 4);
  for (let i = 0; i < out.length; i += 4) {
    const open = ((255 - K[i + 3]) / 255) * (G[i + 3] / 255);
    out[i] = G[i] * open; out[i + 1] = G[i + 1] * open; out[i + 2] = G[i + 2] * open; out[i + 3] = E[i + 3];
  }
  return out;
}
