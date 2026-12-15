"use client";

import { ScrollTrigger } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";
import { useEffect, useRef } from "react";
import { DITHER_CELL } from "@/components/ui/Dither";
import { COLOR } from "@/lib/colors";
import { footer } from "@/content/landing";

// The footer (Ryan, Dec 14): the Bridge lockup (the mark, and the word "Bridge" cut from the
// lockup's own Sora 700 outlines, both Clay at Ryan's request, the word's B as tall as the mark) in a thick clay dither, over a
// light dither field shaped as two mountain ranges that thicken into solid ground, where the
// links sit. Ripples come only from the pointer (bigger on a click) and stay local: a ring
// reaches a short way around the pointer and fades, and it thickens the dither in proportion to
// what is already there, so it swells the mountains and barely marks the empty sky. On the way in, every dot appears
// at its own random moment, scrubbed to the scroll. The lockup keeps its shape and colour:
// ripples change density only, so they never bend or move it.
// Reduced motion: no ripples and no dotting in; the footer is simply there.
//
// Performance (researched Dec 14: dither footers and backgrounds render in a WebGL shader at a
// low resolution and pause off screen; a 2D canvas rewriting every pixel per frame measured
// 19 fps here): the whole field is one fragment shader, drawn at one pixel per dither cell and
// scaled up crisp, so the CPU only sends a few numbers per frame. It draws only while the footer
// is on screen and something is moving, and the lockup is uploaded once as a small texture.

const CELL = DITHER_CELL;
const LOCKUP_W = 0.5; // the lockup's width as a share of the footer's width
const LOCKUP_MAX = 640; // and at most this many CSS px
const MAX_RIPPLES = 12;
const RIPPLE_SPEED = 240; // CSS px per second
const RIPPLE_WIDTH = 24; // CSS px, the ring's soft thickness
const RIPPLE_LIFE = 1.8; // seconds
const RIPPLE_REACH = 230; // CSS px: past this a ring has mostly faded

const VERT = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;

// Cells are counted from the top left. uGround is where the solid ground starts (cells from the
// top); the ridges and the lockup are placed in the area above it.
const FRAG = `
precision highp float;
uniform vec2 uRes;        // canvas size in cells
uniform float uCell;      // CSS px per cell
uniform float uGround;    // first solid row, in cells
uniform float uP;         // dotting in, 0 to 1
uniform float uT;         // seconds
uniform vec4 uR[${MAX_RIPPLES}]; // ripples: x, y (CSS px), start time, strength
uniform sampler2D uMark;  // the lockup, one texel per cell
uniform vec3 uRippleCol;  // the dots a ripple adds (the field's own tint)

const vec3 SNOW = vec3(1.0, 0.988, 0.980);
const vec3 LIGHT = vec3(0.918, 0.827, 0.796);
const vec3 CLAY = vec3(0.471, 0.263, 0.263);

float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float ridge(float px, float s, float mid, float amp) {
  return mid + amp * (0.55 * sin(px * 0.0042 + s) + 0.3 * sin(px * 0.011 + s * 2.3) + 0.15 * sin(px * 0.027 + s * 4.1));
}

void main() {
  vec2 c = vec2(floor(gl_FragCoord.x), uRes.y - 1.0 - floor(gl_FragCoord.y));
  vec2 px = (c + 0.5) * uCell;
  float onMark = texture2D(uMark, (c + 0.5) / uRes).a;
  float bay = bayer4(c) + 0.5 / 16.0;

  // Each dot appears at its own moment; the lockup forms a little after the field.
  float seed = onMark > 0.5 ? 0.25 + 0.75 * hash(c + 71.0) : 0.85 * hash(c);
  vec3 col = SNOW;
  if (seed < uP) {
    if (onMark > 0.5) {
      col = bay < 0.86 ? CLAY : LIGHT;
    } else {
      float v = c.y / uGround;
      // Two ranges: a far, lighter one and a near, denser one, each thickening quickly below
      // its ridge, then solid ground under them.
      float far = 0.36 * smoothstep(0.0, 0.1, v - ridge(px.x, 1.3, 0.3, 0.17)); // its peaks rise into the lockup
      float near = 0.78 * smoothstep(0.0, 0.12, v - ridge(px.x, 4.7, 0.58, 0.12));
      float dens = max(far, near) + smoothstep(0.84, 0.98, v);
      dens *= smoothstep(0.0, 0.1, v);
      float base = dens;
      float local = 0.2 + 1.3 * min(dens, 0.8); // ripples follow the field: strong on it, faint off it
      for (int k = 0; k < ${MAX_RIPPLES}; k++) {
        vec4 r = uR[k];
        float age = uT - r.z;
        if (r.w > 0.0 && age > 0.0 && age < ${RIPPLE_LIFE.toFixed(1)}) {
          float rad = age * ${RIPPLE_SPEED.toFixed(1)};
          float off = (distance(px, r.xy) - rad) / ${RIPPLE_WIDTH.toFixed(1)};
          float reach = rad / ${RIPPLE_REACH.toFixed(1)};
          dens += r.w * local * exp(-off * off) * exp(-reach * reach) * (1.0 - age / ${RIPPLE_LIFE.toFixed(1)});
        }
      }
      float th = bay * 0.65 + hash(c + 17.0) * 0.35;
      if (th < base) col = LIGHT;
      else if (th < dens) col = uRippleCol;
    }
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

export function DitherFooter() {
  const root = useRef<HTMLElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const linksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = root.current;
    const canvas = ref.current;
    const links = linksRef.current;
    if (!section || !canvas || !links) return;
    const reduced = prefersReducedMotion();
    // preserveDrawingBuffer keeps the last frame readable (the tests read it); the canvas only
    // redraws while something moves, so the cost is small.
    const gl = canvas.getContext("webgl", { antialias: false, preserveDrawingBuffer: true, alpha: false });
    if (!gl) return;

    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aLoc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(aLoc);
    gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const uRes = u("uRes");
    const uCell = u("uCell");
    const uGround = u("uGround");
    const uP = u("uP");
    const uT = u("uT");
    const uR = u("uR");
    gl.uniform1i(u("uMark"), 0);
    gl.uniform3fv(u("uRippleCol"), [0.918, 0.827, 0.796]);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const ripples = new Float32Array(MAX_RIPPLES * 4);
    let next = 0;
    const state = { p: reduced ? 1 : 0 };
    let center = { x: 0, y: 0 };
    let markImg: HTMLImageElement | null = null;
    // The word "Bridge", cut from the lockup: its image, size, and its B's top and height.
    const word = { img: new Image(), w: 1, h: 1, bTop: 0, bH: 1 };
    let ready = false;
    let visible = false;
    let raf = 0;
    const t0 = performance.now();
    const now = () => (performance.now() - t0) / 1000;

    const rippling = (t: number) => {
      for (let k = 0; k < MAX_RIPPLES; k++) if (ripples[k * 4 + 3] > 0 && t - ripples[k * 4 + 2] < RIPPLE_LIFE) return true;
      return false;
    };

    const draw = () => {
      if (!ready) return;
      gl.uniform1f(uP, state.p);
      gl.uniform1f(uT, now());
      gl.uniform4fv(uR, ripples);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    // Draws only while on screen and something is moving; otherwise the canvas holds still.
    const loop = () => {
      raf = 0;
      if (!visible || reduced) return;
      draw();
      if (rippling(now())) raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!raf && visible && !reduced) raf = requestAnimationFrame(loop);
    };
    const addRipple = (x: number, y: number, amp: number) => {
      ripples.set([x, y, now(), amp], next * 4);
      next = (next + 1) % MAX_RIPPLES;
      kick();
    };

    // Sizes the canvas to one pixel per cell, and redraws the lockup texture.
    const layout = () => {
      if (!markImg) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const cols = Math.ceil(w / CELL);
      const rows = Math.ceil(h / CELL);
      canvas.width = cols;
      canvas.height = rows;
      gl.viewport(0, 0, cols, rows);
      // Solid ground starts at the links' first line, so they sit up in the dither's last rise.
      const groundPx = h - links.offsetHeight + 72;
      center = { x: w / 2, y: groundPx * 0.3 };

      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const o = off.getContext("2d")!;
      // The word comes from the lockup's own outlines (Sora 700), scaled so its B is as tall as
      // the mark, and set on the mark's baseline.
      const markH = 70;
      const markW = 96;
      const ws = markH / word.bH; // word units to mark units
      const wordW = word.w * ws;
      const gap = markH * 0.36;
      const total = markW + gap + wordW;
      const k = Math.min(LOCKUP_MAX, w * LOCKUP_W) / CELL / total;
      const left = center.x / CELL - (total * k) / 2;
      const top = center.y / CELL - (markH * k) / 2;
      o.drawImage(markImg, left, top, markW * k, markH * k);
      const wl = left + (markW + gap) * k;
      const wt = top - word.bTop * ws * k; // the B's top lines up with the mark's top
      o.drawImage(word.img, wl, wt, wordW * k, word.h * ws * k);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);

      gl.uniform2f(uRes, cols, rows);
      gl.uniform1f(uCell, CELL);
      gl.uniform1f(uGround, Math.max(1, groundPx / CELL));
      ready = true;
      draw();
    };

    // Pointer ripples: one every so often while moving, a bigger one on a click.
    let lastMove = { x: -1e4, y: -1e4, t: 0 };
    const at = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e: PointerEvent) => {
      if (reduced || state.p < 0.6) return;
      const p = at(e);
      const t = now();
      // Few and far between, so a sweep leaves a ring or two, not a stack of circles.
      if (Math.hypot(p.x - lastMove.x, p.y - lastMove.y) < 90 || t - lastMove.t < 0.18) return;
      lastMove = { ...p, t };
      addRipple(p.x, p.y, 0.45);
    };
    const onDown = (e: PointerEvent) => {
      if (reduced || state.p < 0.6) return;
      const p = at(e);
      addRipple(p.x, p.y, 0.85);
    };
    section.addEventListener("pointermove", onMove, { passive: true });
    section.addEventListener("pointerdown", onDown, { passive: true });

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      kick();
    });
    io.observe(section);

    // Dotting in, scrubbed to the scroll: one draw per scroll update, no loop needed.
    const st = reduced
      ? null
      : ScrollTrigger.create({
          trigger: section,
          start: "top bottom",
          end: "top 25%",
          scrub: 0.6,
          onUpdate: (self) => {
            state.p = self.progress;
            if (!raf) draw();
          },
        });

    const ro = new ResizeObserver(() => layout());
    let alive = true;
    const loadImg = (src: string) =>
      new Promise<HTMLImageElement>((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = src;
      });
    // Cuts the word out of the lockup SVG: its outlined path, on its own, measured in the DOM.
    const loadWord = async () => {
      const txt = await (await fetch("/brand/bridge-lockup.svg")).text();
      const doc = new DOMParser().parseFromString(txt, "image/svg+xml");
      const path = [...doc.querySelectorAll("path")].find((p) => p.getAttribute("fill") !== COLOR.clay);
      if (!path) throw new Error("no word path in the lockup");
      const NS = "http://www.w3.org/2000/svg";
      const probe = document.createElementNS(NS, "svg");
      probe.setAttribute("style", "position:absolute;width:0;height:0;visibility:hidden");
      const g = document.createElementNS(NS, "g");
      g.appendChild(document.importNode(path, true));
      probe.appendChild(g);
      document.body.appendChild(probe);
      const bb = g.getBBox();
      probe.remove();
      path.setAttribute("fill", "#000");
      const svg = `<svg xmlns="${NS}" viewBox="${bb.x} ${bb.y} ${bb.width} ${bb.height}" width="${bb.width * 8}" height="${bb.height * 8}">${path.outerHTML}</svg>`;
      word.img = await loadImg(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
      word.w = bb.width;
      word.h = bb.height;
      // The B is the first glyph: find its top and bottom in the leftmost columns.
      const m = document.createElement("canvas");
      m.width = Math.ceil(bb.width * 4);
      m.height = Math.ceil(bb.height * 4);
      const mc = m.getContext("2d")!;
      mc.drawImage(word.img, 0, 0, m.width, m.height);
      const a = mc.getImageData(0, 0, Math.ceil(m.height * 0.3), m.height).data;
      const cw = Math.ceil(m.height * 0.3);
      let t = m.height;
      let b = 0;
      for (let y = 0; y < m.height; y++)
        for (let x = 0; x < cw; x++)
          if (a[(y * cw + x) * 4 + 3] > 128) {
            t = Math.min(t, y);
            b = Math.max(b, y);
          }
      word.bTop = t / 4;
      word.bH = Math.max(1, (b - t + 1) / 4);
    };
    Promise.all([loadImg("/brand/bridge-mark.svg"), loadWord()])
      .then(([im]) => {
        if (!alive) return;
        markImg = im;
        layout();
        ro.observe(section);
      })
      .catch((e) => console.error(e));

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      st?.kill();
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerdown", onDown);
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, []);

  return (
    <footer ref={root} data-footer="" className="relative h-[88svh] min-h-[640px] overflow-hidden bg-snow">
      <canvas ref={ref} data-footer-dither="" aria-hidden="true" className="absolute inset-0 h-full w-full [image-rendering:pixelated]" />
      <h2 className="sr-only">{footer.heading}</h2>
      {/* The links sit on the solid ground at the bottom of the field. */}
      <div ref={linksRef} className="absolute inset-x-0 bottom-0 px-8 pt-2 pb-8 xl:px-14">
        <div className="mx-auto grid max-w-[560px] grid-cols-2 gap-12">
          {footer.columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="font-mono text-[12px] text-body">{col.title}</p>
              <ul className="mt-4 space-y-3">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="rounded-md text-[16px] text-shadow-grey underline-offset-4 hover:text-clay hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-clay"
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="mt-10 text-center text-[13px] text-body">{footer.note}</p>
      </div>
    </footer>
  );
}
