// Пока идёт прелоадер, свет и вступительные анимации ждут. Класс pre ставит скрипт в <head> до первой отрисовки.
const waiting = new Set<() => void>();
export const gate = { closed: typeof document !== "undefined" && document.documentElement.classList.contains("pre") };
export function openGate() { if (!gate.closed) return; gate.closed = false; waiting.forEach((f) => f()); waiting.clear(); }
export function whenOpen(f: () => void) { if (!gate.closed) { f(); return () => {}; } waiting.add(f); return () => { waiting.delete(f); }; }
// один раз за сессию; «меньше движения» — без прелоадера; ?pre — показать снова
export const HEAD = `try{var d=document.documentElement,f=/[?&]pre\\b/.test(location.search);if(!matchMedia("(prefers-reduced-motion: reduce)").matches&&(f||!sessionStorage.pre)){d.classList.add("pre");sessionStorage.pre=1}}catch(e){}`;
