import { drawShamsa } from "./shamsa";
self.onmessage = (e: MessageEvent<number>) => {
  const px = drawShamsa(e.data, (n) => new OffscreenCanvas(n, n));
  (self as unknown as Worker).postMessage(px, [px.buffer]);
};
