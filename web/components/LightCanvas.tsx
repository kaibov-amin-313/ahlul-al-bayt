"use client";
import { useEffect, useRef } from "react";
import { approach, current, layout } from "@/lib/light";
import { frag, vert } from "./shader";
import { drawShamsa } from "./shamsa";

export default function LightCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) { canvas.dataset.off = ""; canvas.dataset.on = ""; return; } // остаётся CSS-свет из globals.css

    let dead = false, worker: Worker | null = null, stop = () => {};
    const size = innerWidth < 700 ? 1024 : 2048;
    // узор рисуем в отдельном потоке, чтобы страница не замирала
    const pixels = new Promise<Uint8Array>((done) => {
      const here = () => done(drawShamsa(size));
      if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined") return here();
      try {
        worker = new Worker(new URL("./shamsa.worker.ts", import.meta.url));
        worker.onmessage = (e: MessageEvent<Uint8Array>) => { done(e.data); worker?.terminate(); };
        worker.onerror = () => { worker?.terminate(); if (!dead) here(); };
        worker.postMessage(size);
      } catch { here(); }
    });
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vert));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(prog);
    // где можно, ждём сборку шейдера, не останавливая страницу
    const par = gl.getExtension("KHR_parallel_shader_compile");
    const linked = new Promise<void>((done) => { const chk = () => (dead || !par || gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR) ? done() : void setTimeout(chk, 16)); chk(); });

    Promise.all([pixels, linked]).then(([px]) => {
    if (dead) return;
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); canvas.dataset.off = ""; return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const U = { res: u("uRes"), ptr: u("uPtr"), t: u("uT"), r: u("uR"), c: u("uC"), a: u("uA"), b: u("uB") };

    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let scale = Math.min(devicePixelRatio, 1.5);
    const resize = () => {
      canvas.width = Math.round(innerWidth * scale);
      canvas.height = Math.round(innerHeight * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      layout();
    };
    resize();
    addEventListener("resize", resize);

    const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      ptr.tx = (e.clientX / innerWidth) * 2 - 1;
      ptr.ty = 1 - (e.clientY / innerHeight) * 2;
    };
    addEventListener("pointermove", move, { passive: true });

    let raf = 0, last = performance.now(), time = 0, slow = 0, frames = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const raw = (now - last) / 1000;
      last = now;
      const dt = Math.min(raf ? raw : 0, 0.05);
      const still = calm.matches;
      if (!still) time += dt;
      approach(dt, still);
      ptr.x += ((still ? 0 : ptr.tx) - ptr.x) * 0.05;
      ptr.y += ((still ? 0 : ptr.ty) - ptr.y) * 0.05;

      // устройство не успевает — снижаем разрешение, а не плавность
      frames++;
      if (raw > 0.022 && raw < 0.2) slow++;
      if (frames === 45) {
        if (slow > 18 && scale > 0.6) { scale = Math.max(0.6, scale * 0.8); resize(); }
        frames = slow = 0;
      }

      const c = current;
      gl.uniform2f(U.res, canvas.width, canvas.height);
      gl.uniform2f(U.ptr, ptr.x, ptr.y);
      gl.uniform1f(U.t, time + 20);
      gl.uniform1f(U.r, c.red);
      gl.uniform3f(U.c, c.x, c.y, c.r);
      gl.uniform4f(U.a, c.power, c.engrave, c.beam, c.angle);
      gl.uniform4f(U.b, c.step, c.lit, c.veil, c.wide);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    // первый кадр дожидаемся целиком: только после него свет готов
    raf = requestAnimationFrame((t) => {
      last = t; draw(t);
      const p = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p);
      requestAnimationFrame((t2) => { last = t2; frames = slow = 0; canvas.dataset.on = ""; });
    });

    stop = () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
      removeEventListener("pointermove", move);
    };
    });
    return () => { dead = true; worker?.terminate(); stop(); };
  }, []);

  return <canvas ref={ref} className="light" aria-hidden="true" />;
}
