import type { Book } from "@/lib/books";
// Переплёт в традиции исламской книги: кожа, тиснёная золотом рамка, шамса в центре, угольники.
// У каждой темы своя кожа и число лучей; рисунок звезды зависит от номера книги.
const SKIN: Record<string, [string, string, number]> = {
  quran: ["#17503c", "#0a2a1f", 12], hadith: ["#5a3417", "#2b170a", 8], ahl: ["#0f3f3c", "#06211f", 14], aqida: ["#2d3f1a", "#151f0b", 10],
  fiqh: ["#4a2a1a", "#22120a", 8], dua: ["#1c4a4a", "#0b2626", 16], ethics: ["#4d3f17", "#241d09", 10], family: ["#5b2a1f", "#2a120c", 12],
  history: ["#3a3320", "#1b170d", 9], dialog: ["#22453a", "#0e211b", 11], kids: ["#6a4a14", "#352408", 8], lang: ["#33402f", "#171e15", 10],
};
const P = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
export default function Binding({ book }: { book: Pick<Book, "id" | "theme"> }) {
  const [c1, c2, n] = SKIN[book.theme], s = +book.id.slice(3), A = (Math.PI * 2) / n;
  const star = (R: number, k: number, off = 0) => { // звёздчатый многоугольник {n/k}
    let d = ""; const seen = new Set<number>();
    for (let st = 0; st < n; st++) { if (seen.has(st)) continue; let i = st; d += `M${P(R, i * A + off)}`; do { seen.add(i); i = (i + k) % n; d += `L${P(R, i * A + off)}`; } while (i !== st); }
    return d;
  };
  const petals = (R: number, r: number, off = 0) => Array.from({ length: n }, (_, i) => `${i ? "L" : "M"}${P(R, i * A + off)}L${P(r, (i + 0.5) * A + off)}`).join("") + "Z";
  const k = Math.max(2, Math.floor(n / 2) - 1 - (s % 2)), off = -Math.PI / 2, id = "b" + book.id;
  const corner = `M0 0H64C50 6 44 14 42 24C32 24 26 30 24 42C14 44 6 50 0 64Z`;
  return (
    <svg viewBox="0 0 300 420" className="binding" aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="50%" cy="46%" r="75%"><stop offset="0" stopColor={c1} /><stop offset="1" stopColor={c2} /></radialGradient>
      </defs>
      <rect width="300" height="420" fill={`url(#${id})`} />
      <rect width="16" height="420" fill="#000" opacity=".22" /><path d="M16 0V420" stroke="#fff" opacity=".07" />
      <g fill="none" stroke="#e0b862" strokeLinejoin="round">
        <rect x="30" y="18" width="252" height="384" strokeWidth="2.4" /><rect x="38" y="26" width="236" height="368" strokeWidth=".9" opacity=".8" />
        {[[39, 27, 1, 1], [273, 27, -1, 1], [39, 393, 1, -1], [273, 393, -1, -1]].map(([x, y, a, b], i) => <g key={i} transform={`translate(${x} ${y}) scale(${a} ${b})`}><path d={corner} fill="#e0b862" fillOpacity=".16" strokeWidth="1.3" /><path d="M8 8H38C30 13 28 18 28 28C18 28 13 30 8 38Z" strokeWidth=".9" opacity=".8" /></g>)}
        <g transform="translate(156 210)">
          <path d={petals(92, 80, off)} fill="#e0b862" fillOpacity=".14" strokeWidth="1.6" />
          <path d={petals(82, 70, off + A / 2)} strokeWidth=".8" opacity=".7" />
          <path d={star(66, k, off)} strokeWidth="1.5" />
          {s % 3 !== 0 && <path d={star(66, Math.max(2, k - 1), off)} strokeWidth=".7" opacity=".7" />}
          <path d={petals(30, 15, off + (s % 2 ? A / 2 : 0))} fill="#e0b862" fillOpacity=".85" stroke="none" />
          <circle r="9" fill={c2} strokeWidth="1.2" />
          {[-1, 1].map((d) => <path key={d} transform={`scale(1 ${d})`} d="M0 96L5 104L14 112C12 122 5 128 0 142C-5 128 -12 122 -14 112L-5 104Z" fill="#e0b862" fillOpacity=".22" strokeWidth="1.3" />)}
        </g>
      </g>
    </svg>
  );
}
