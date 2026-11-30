"use client";

import { useEffect, useRef, type RefObject } from "react";
import { bayer4, drawMark } from "./mark";
import { prefersReducedMotion } from "@/lib/gsap";

/**
 * Water surface for the hero.
 * - A height-field wave simulation runs on the GPU (two half-float textures, ping-pong).
 * - The display pass refracts the clinic mark through the surface and draws it as a
 *   pixel dither, plus soft shading so ripples read on the pale background.
 * Pointer movement drops ripples, clicks splash, and the mark pulses on its own.
 * Falls back to a still Canvas2D dither when WebGL2 or float targets are missing.
 */

type Props = {
  /** Element that receives pointer events (the hero section). */
  target: RefObject<HTMLElement | null>;
  /** Element whose box the mark is drawn into. */
  slot: RefObject<HTMLElement | null>;
  className?: string;
  /** Called with false when the GPU path is unavailable. */
  onReady?: (gpu: boolean) => void;
};

const config = {
  simScale: 0.25,      // simulation texels per CSS pixel
  damping: 0.986,
  stepHz: 60,
  cell: 5,             // dither cell size, CSS px
  refract: 0.018,      // how far the mark bends through a ripple
  pointer: { radius: 0.022, strength: 0.9, maxPerFrame: 6 },
  click: { radius: 0.05, strength: 4.5 },
  pulse: { every: 3.6, radius: 0.09, strength: 1.2 },
  maxDpr: { desktop: 1.5, mobile: 2 },
};

const VERT = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const SIM = `#version 300 es
precision highp float;
uniform sampler2D uState; uniform vec2 uTexel; uniform float uAspect; uniform float uDamping;
uniform vec4 uDrops[8]; uniform int uDropCount;
in vec2 vUv; out vec4 o;
void main(){
  vec4 s = texture(uState, vUv);
  float l = texture(uState, vUv - vec2(uTexel.x, 0.0)).r;
  float r = texture(uState, vUv + vec2(uTexel.x, 0.0)).r;
  float d = texture(uState, vUv - vec2(0.0, uTexel.y)).r;
  float u = texture(uState, vUv + vec2(0.0, uTexel.y)).r;
  float next = ((l + r + u + d) * 0.5 - s.g) * uDamping;
  for (int i = 0; i < 8; i++) {
    if (i >= uDropCount) break;
    vec2 p = vUv - uDrops[i].xy; p.x *= uAspect;
    float f = 1.0 - smoothstep(0.0, uDrops[i].w, length(p));
    next += uDrops[i].z * f * f;
  }
  o = vec4(next, s.r, 0.0, 1.0);
}`;

const DRAW = `#version 300 es
precision highp float;
uniform sampler2D uState; uniform sampler2D uMark;
uniform vec2 uRes; uniform vec2 uTexel; uniform float uCell; uniform float uTime;
uniform vec4 uMarkRect; uniform float uRefract; uniform float uAspect;
uniform vec3 cBg; uniform vec3 cPaper; uniform vec3 cDeep; uniform vec3 cAccent; uniform vec3 cLight;
in vec2 vUv; out vec4 o;

float bayer(vec2 c){
  int x = int(mod(c.x, 4.0)); int y = int(mod(c.y, 4.0));
  int m[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
  return (float(m[y*4+x]) + 0.5) / 16.0;
}
vec2 grad(vec2 uv){
  float l = texture(uState, uv - vec2(uTexel.x, 0.0)).r;
  float r = texture(uState, uv + vec2(uTexel.x, 0.0)).r;
  float d = texture(uState, uv - vec2(0.0, uTexel.y)).r;
  float u = texture(uState, uv + vec2(0.0, uTexel.y)).r;
  return vec2(r - l, u - d);
}
vec2 rot(vec2 p, float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c) * p; }

void main(){
  vec2 g = grad(vUv);
  vec3 n = normalize(vec3(-g * 6.0, 1.0));

  // ground: paper fading to ice, shaded by the surface normal
  vec2 mc = uMarkRect.xy + uMarkRect.zw * 0.5;
  vec2 q = (vUv - mc); q.x *= uAspect;
  float dist = length(q);
  vec3 bg = mix(cBg, cPaper, smoothstep(0.05, 0.75, dist));
  float light = dot(n, normalize(vec3(-0.35, 0.55, 1.0)));
  bg *= 0.965 + 0.035 * light;
  bg += pow(max(light, 0.0), 40.0) * 0.12;
  bg = mix(bg, cLight, 0.18 * (1.0 - smoothstep(0.0, 0.004, abs(dist - uMarkRect.z * uAspect * 0.62))));

  // dither cell
  vec2 px = gl_FragCoord.xy;
  vec2 cell = floor(px / uCell);
  vec2 inCell = fract(px / uCell);
  vec2 cuv = (cell + 0.5) * uCell / uRes;
  vec2 cg = grad(cuv);
  vec2 muv = (cuv + cg * uRefract - uMarkRect.xy) / uMarkRect.zw;
  muv = rot(muv - 0.5, uTime * 0.03) * (1.0 + 0.015 * sin(uTime * 0.9)) + 0.5;

  vec4 m = vec4(0.0);
  if (all(greaterThanEqual(muv, vec2(0.0))) && all(lessThanEqual(muv, vec2(1.0)))) {
    m = texture(uMark, vec2(muv.x, 1.0 - muv.y));
  }
  float b = bayer(cell);
  float edge = 0.14;
  float square = step(edge, inCell.x) * step(inCell.x, 1.0 - edge) * step(edge, inCell.y) * step(inCell.y, 1.0 - edge);
  float on = step(b * 0.85 + 0.08, m.a) * square;

  float t = clamp(m.r + (b - 0.5) * 0.34 + cg.x * 2.0, 0.0, 1.0);
  vec3 col = t < 0.42 ? cDeep : (t < 0.8 ? cAccent : cLight);
  col *= 0.92 + 0.08 * light;

  o = vec4(mix(bg, col, on), 1.0);
}`;

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.trim().replace("#", "");
  const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(v, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function compile(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? "shader");
    gl.attachShader(prog, sh);
  }
  gl.bindAttribLocation(prog, 0, "aPos");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
  const uni = new Map<string, WebGLUniformLocation | null>();
  return {
    prog,
    u: (name: string) => {
      if (!uni.has(name)) uni.set(name, gl.getUniformLocation(prog, name));
      return uni.get(name)!;
    },
  };
}

export function RippleField({ target, slot, className, onReady }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = target.current;
    if (!canvas || !host) return;

    const css = getComputedStyle(document.documentElement);
    const color = (name: string, fallback: string) => hexToRgb(css.getPropertyValue(name) || fallback);
    const palette = {
      bg: color("--ice", "#eef7f5"),
      paper: color("--paper", "#ffffff"),
      deep: color("--accent-deep", "#0f5c57"),
      accent: color("--accent", "#1f9d8f"),
      light: color("--accent-light", "#8fd9cf"),
    };
    const reduced = prefersReducedMotion();
    const mobile = window.matchMedia("(max-width: 767px), (hover: none)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? config.maxDpr.mobile : config.maxDpr.desktop);
    const markCanvas = drawMark(512);

    // Probe on a throwaway canvas: once a canvas has a WebGL context it can't fall back to 2D.
    const probe = document.createElement("canvas").getContext("webgl2");
    const gpuOk = !!probe && !!(probe.getExtension("EXT_color_buffer_float") || probe.getExtension("EXT_color_buffer_half_float"));
    probe?.getExtension("WEBGL_lose_context")?.loseContext();

    // ---------- fallback: one still frame drawn on the CPU ----------
    if (!gpuOk) {
      const ctx = canvas.getContext("2d");
      const drawStill = () => {
        if (!ctx) return;
        const w = (canvas.width = host.clientWidth * dpr);
        const h = (canvas.height = host.clientHeight * dpr);
        const rgb = (c: number[]) => `rgb(${c.map((v) => Math.round(v * 255)).join(",")})`;
        ctx.fillStyle = rgb(palette.paper);
        ctx.fillRect(0, 0, w, h);
        const s = slot.current?.getBoundingClientRect();
        const hb = host.getBoundingClientRect();
        if (!s) return;
        const mx = (s.left - hb.left) * dpr, my = (s.top - hb.top) * dpr, mw = s.width * dpr, mh = s.height * dpr;
        const src = markCanvas.getContext("2d")!.getImageData(0, 0, 512, 512).data;
        const cell = config.cell * dpr;
        for (let y = 0; y < mh; y += cell) {
          for (let x = 0; x < mw; x += cell) {
            const sx = Math.floor(((x + cell / 2) / mw) * 512), sy = Math.floor(((y + cell / 2) / mh) * 512);
            const i = (sy * 512 + sx) * 4;
            const b = bayer4(x / cell, y / cell);
            if (src[i + 3] / 255 < b * 0.85 + 0.08) continue;
            const t = src[i] / 255 + (b - 0.5) * 0.34;
            ctx.fillStyle = rgb(t < 0.42 ? palette.deep : t < 0.8 ? palette.accent : palette.light);
            ctx.fillRect(mx + x + cell * 0.14, my + y + cell * 0.14, cell * 0.72, cell * 0.72);
          }
        }
      };
      drawStill();
      window.addEventListener("resize", drawStill);
      onReady?.(false);
      return () => window.removeEventListener("resize", drawStill);
    }

    // ---------- GPU path ----------
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, premultipliedAlpha: false })!;
    if (!gl.getExtension("EXT_color_buffer_float")) gl.getExtension("EXT_color_buffer_half_float");
    const sim = compile(gl, VERT, SIM);
    const draw = compile(gl, VERT, DRAW);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const markTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, markTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, markCanvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    let simW = 1, simH = 1;
    let targets: { tex: WebGLTexture; fbo: WebGLFramebuffer }[] = [];
    let front = 0;
    const markRect = [0.3, 0.3, 0.3, 0.3];

    const makeTargets = () => {
      for (const t of targets) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); }
      targets = [0, 1].map(() => {
        const tex = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, simW, simH, 0, gl.RGBA, gl.HALF_FLOAT, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const fbo = gl.createFramebuffer()!;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return { tex, fbo };
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };

    const measure = () => {
      const w = host.clientWidth, h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const nw = Math.max(32, Math.round(w * config.simScale));
      const nh = Math.max(32, Math.round(h * config.simScale));
      if (nw !== simW || nh !== simH) { simW = nw; simH = nh; makeTargets(); }
      const hb = host.getBoundingClientRect();
      const s = slot.current?.getBoundingClientRect();
      if (s) {
        markRect[0] = (s.left - hb.left) / w;
        markRect[1] = 1 - (s.bottom - hb.top) / h;
        markRect[2] = s.width / w;
        markRect[3] = s.height / h;
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host);

    // ---------- input ----------
    const drops: number[][] = [];
    let last: { x: number; y: number } | null = null;
    const toUv = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height, w: r.width };
    };
    const onMove = (e: PointerEvent) => {
      if (reduced) return;
      const p = toUv(e);
      if (last) {
        const speed = Math.hypot((p.x - last.x) * p.w, (p.y - last.y) * p.w);
        const s = Math.min(1, speed / 40) * config.pointer.strength;
        if (s > 0.02 && drops.length < config.pointer.maxPerFrame) drops.push([p.x, p.y, s, config.pointer.radius]);
      }
      last = p;
    };
    const onLeave = () => { last = null; };
    const onDown = (e: PointerEvent) => {
      if (reduced) return;
      const p = toUv(e);
      drops.push([p.x, p.y, config.click.strength, config.click.radius]);
    };
    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerleave", onLeave, { passive: true });
    host.addEventListener("pointerdown", onDown, { passive: true });

    // ---------- loop ----------
    let visible = true, inView = true, raf = 0, acc = 0, prev = performance.now(), lastPulse = 0;
    const start = performance.now();
    const io = new IntersectionObserver(([e]) => { inView = !!e?.isIntersecting; if (inView) loop(); });
    io.observe(host);
    const onVis = () => { visible = document.visibilityState === "visible"; if (visible) { prev = performance.now(); loop(); } };
    document.addEventListener("visibilitychange", onVis);

    const step = () => {
      const src = targets[front], dst = targets[1 - front];
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
      gl.viewport(0, 0, simW, simH);
      gl.useProgram(sim.prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src.tex);
      gl.uniform1i(sim.u("uState"), 0);
      gl.uniform2f(sim.u("uTexel"), 1 / simW, 1 / simH);
      gl.uniform1f(sim.u("uAspect"), simW / simH);
      gl.uniform1f(sim.u("uDamping"), config.damping);
      const batch = drops.splice(0, 8);
      const flat = new Float32Array(32);
      batch.forEach((d, i) => flat.set(d, i * 4));
      gl.uniform4fv(sim.u("uDrops[0]"), flat);
      gl.uniform1i(sim.u("uDropCount"), batch.length);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      front = 1 - front;
    };

    const render = (time: number) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(draw.prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, targets[front].tex);
      gl.uniform1i(draw.u("uState"), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, markTex);
      gl.uniform1i(draw.u("uMark"), 1);
      gl.uniform2f(draw.u("uRes"), canvas.width, canvas.height);
      gl.uniform2f(draw.u("uTexel"), 1 / simW, 1 / simH);
      gl.uniform1f(draw.u("uCell"), config.cell * dpr);
      gl.uniform1f(draw.u("uTime"), reduced ? 0 : time);
      gl.uniform4fv(draw.u("uMarkRect"), markRect);
      gl.uniform1f(draw.u("uRefract"), config.refract);
      gl.uniform1f(draw.u("uAspect"), canvas.width / canvas.height);
      gl.uniform3fv(draw.u("cBg"), palette.bg);
      gl.uniform3fv(draw.u("cPaper"), palette.paper);
      gl.uniform3fv(draw.u("cDeep"), palette.deep);
      gl.uniform3fv(draw.u("cAccent"), palette.accent);
      gl.uniform3fv(draw.u("cLight"), palette.light);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    function loop() {
      cancelAnimationFrame(raf);
      if (!visible || !inView) return;
      if (reduced) { render(0); return; }
      raf = requestAnimationFrame((now) => {
        const dt = Math.min(0.1, (now - prev) / 1000);
        prev = now;
        const t = (now - start) / 1000;
        if (t - lastPulse > config.pulse.every) {
          lastPulse = t;
          drops.push([markRect[0] + markRect[2] / 2, markRect[1] + markRect[3] / 2, config.pulse.strength, config.pulse.radius]);
        }
        acc += dt;
        const stepDt = 1 / config.stepHz;
        let n = 0;
        while (acc >= stepDt && n < 3) { step(); acc -= stepDt; n++; }
        render(t);
        loop();
      });
    }
    render(0);
    onReady?.(true);
    loop();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointerdown", onDown);
      for (const t of targets) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); }
      gl.deleteTexture(markTex);
      gl.deleteBuffer(buf);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(sim.prog);
      gl.deleteProgram(draw.prog);
    };
  }, [target, slot, onReady]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
