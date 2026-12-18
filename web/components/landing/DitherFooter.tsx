"use client";

import { ScrollTrigger } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";
import { useEffect, useRef } from "react";
import { DITHER_CELL } from "@/components/ui/Dither";
import { COLOR } from "@/lib/colors";
import { footer } from "@/content/landing";

// The footer (Ryan, Dec 14; reworked Dec 17): a hairline cuts it off from the page. The Bridge
// lockup (the mark, and the word "Bridge" cut from the lockup's own Sora 700 outlines, both Clay,
// the word's B as tall as the mark) sits on the left in a thick clay dither, and the two link
// columns sit on the right, inside the same field: a light dither that thickens smoothly from
// the top to the bottom (a gradient, no shapes). Ripples come only from a cursor that is really
// moving (a scroll or a page load never makes one). Like a point moving through water, the
// cursor drops small rings close together along its path, so they overlap into a wake behind
// it; each spreads a short way and fades, and a faster cursor leaves a slightly stronger wake. On the way in, every dot appears at
// its own random moment, scrubbed to the scroll. Ripples change density only, so they never bend
// or move the lockup.
// Reduced motion: no ripples and no dotting in; the footer is simply there.
//
// Performance (researched Dec 14: dither footers and backgrounds render in a WebGL shader at a
// low resolution and pause off screen; a 2D canvas rewriting every pixel per frame measured
// 19 fps here): the whole field is one fragment shader, drawn at one pixel per dither cell and
// scaled up crisp, so the CPU only sends a few numbers per frame. It draws only while the footer
// is on screen and something is moving, and the lockup is uploaded once as a small texture.

const CELL = DITHER_CELL;
const LOCKUP_W = 0.36; // the lockup's width as a share of the footer's width
const LOCKUP_W_PHONE = 0.66; // on phones, where it sits alone above the links
const LOCKUP_MAX = 520; // and at most this many CSS px
const MAX_RIPPLES = 32;
const RIPPLE_SPEED = 70; // CSS px per second: slow and calm
const RIPPLE_WIDTH = 9; // CSS px, the ring's soft thickness
const RIPPLE_LIFE = 1.6; // seconds
const RIPPLE_REACH = 80; // CSS px: past this a ring has mostly faded

const VERT = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;

// Cells are counted from the top left; the lockup sits on the left, the links on the right.
const FRAG = `
precision highp float;
uniform vec2 uRes;        // canvas size in cells
uniform float uCell;      // CSS px per cell
uniform float uP;         // dotting in, 0 to 1
uniform float uT;         // seconds
uniform vec4 uR[${MAX_RIPPLES}]; // ripples: x, y (CSS px), start time, strength
uniform sampler2D uMark;  // the lockup, one texel per cell
uniform vec3 uRippleCol;  // the deeper tint a ring gives the dots it passes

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
      // A smooth gradient: empty at the hairline, thickening to almost solid at the bottom.
      float v = c.y / uRes.y;
      float dens = 0.92 * pow(smoothstep(0.02, 1.0, v), 1.35);
      float base = dens;
      float ring = 0.0;
      for (int k = 0; k < ${MAX_RIPPLES}; k++) {
        vec4 r = uR[k];
        float age = uT - r.z;
        if (r.w > 0.0 && age > 0.0 && age < ${RIPPLE_LIFE.toFixed(1)}) {
          float rad = age * ${RIPPLE_SPEED.toFixed(1)};
          float off = (distance(px, r.xy) - rad) / ${RIPPLE_WIDTH.toFixed(1)};
          float reach = rad / ${RIPPLE_REACH.toFixed(1)};
          float fade = 1.0 - age / ${RIPPLE_LIFE.toFixed(1)};
          ring += r.w * exp(-off * off) * exp(-reach * reach) * fade * fade;
        }
      }
      float th = bay * 0.65 + hash(c + 17.0) * 0.35;
      // Inside a ring, the dots there turn a shade deeper and a few more appear, so the ring
      // reads on thin and thick parts of the gradient alike without changing its shape.
      if (th < base + ring * 0.35) col = hash(c + 41.0) < ring ? uRippleCol : LIGHT;
    }
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

export function DitherFooter() {
  const root = useRef<HTMLElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const section = root.current;
    const canvas = ref.current;
    if (!section || !canvas) return;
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
    const uP = u("uP");
    const uT = u("uT");
    const uR = u("uR");
    gl.uniform1i(u("uMark"), 0);
    gl.uniform3fv(u("uRippleCol"), [0.776, 0.612, 0.580]); // a shade deeper than the field (#C69C94)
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
      // The lockup sits in the left half, level with the link columns on the right; on narrow
      // screens it centres above them.
      const wide = w >= 900;
      center = wide ? { x: w * 0.28, y: h * 0.42 } : { x: w / 2, y: h * 0.24 };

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
      const k = Math.min(LOCKUP_MAX, w * (w < 768 ? LOCKUP_W_PHONE : LOCKUP_W)) / CELL / total;
      const left = center.x / CELL - (total * k) / 2;
      const top = center.y / CELL - (markH * k) / 2;
      o.drawImage(markImg, left, top, markW * k, markH * k);
      const wl = left + (markW + gap) * k;
      const wt = top - word.bTop * ws * k; // the B's top lines up with the mark's top
      o.drawImage(word.img, wl, wt, wordW * k, word.h * ws * k);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);

      gl.uniform2f(uRes, cols, rows);
      gl.uniform1f(uCell, CELL);
      ready = true;
      draw();
    };

    // Ripples only from a cursor that is really moving. Scrolling or a page load can fire a
    // pointermove with no movement, so those (movementX and movementY both 0) are ignored, and
    // touch never ripples.
    let lastMove = { x: -1e4, y: -1e4, t: 0 };
    const at = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e: PointerEvent) => {
      if (reduced || state.p < 0.6 || e.pointerType === "touch") return;
      if (e.movementX === 0 && e.movementY === 0) return;
      const p = at(e);
      const t = now();
      // A small ring every few px of travel, so they run together into one wake.
      const dist = Math.hypot(p.x - lastMove.x, p.y - lastMove.y);
      const dt = t - lastMove.t;
      if (dist < 16 || dt < 0.025) return;
      const speed = dt < 1 ? dist / dt : 0; // px per second
      lastMove = { ...p, t };
      addRipple(p.x, p.y, Math.min(0.6, 0.3 + speed * 0.0002));
    };
    section.addEventListener("pointermove", onMove, { passive: true });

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
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, []);

  return (
    <footer ref={root} data-footer="" className="relative h-[72svh] min-h-[560px] overflow-hidden border-t border-line bg-snow">
      <canvas ref={ref} data-footer-dither="" aria-hidden="true" className="absolute inset-0 h-full w-full [image-rendering:pixelated]" />
      <h2 className="sr-only">{footer.heading}</h2>
      {/* The links sit inside the dither, to the right of the lockup: centred on its middle (the
          shader puts it at 42% of the height, 28% across, at most 260px either side) and spread
          evenly over the space between its right edge and the page edge. On narrow screens they
          sit under it. */}
      <div className="absolute inset-x-8 top-[44%] flex justify-evenly max-md:inset-x-4 max-md:top-[38%] min-[900px]:inset-x-auto min-[900px]:top-[42%] min-[900px]:right-14 min-[900px]:left-[calc(28%+min(260px,18%))] min-[900px]:-translate-y-1/2">
          {footer.columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="font-mono text-[13px] text-body">{col.title}</p>
              <ul className="mt-4 space-y-3 max-md:mt-1 max-md:space-y-0">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="rounded-md text-[18px] max-md:inline-flex max-md:min-h-12 max-md:items-center font-semibold text-shadow-grey underline-offset-4 hover:text-clay hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-clay"
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
      </div>
      <p className="absolute inset-x-0 bottom-6 text-center text-[13px] text-shadow-grey">{footer.note}</p>
    </footer>
  );
}
