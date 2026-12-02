import type Lenis from "lenis";
type W = { __lenis?: Lenis };
export const getLenis = () => (typeof window === "undefined" ? undefined : (window as unknown as W).__lenis);
export const setLenis = (l?: Lenis) => { (window as unknown as W).__lenis = l; };
