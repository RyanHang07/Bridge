"use client";

import { useEffect, useRef } from "react";

// The hero's dither background (picked Dec 14), and its exit: as the scene clears, the clay
// pixels flicker out a few at a time until only Snow is left. The scroll timeline sets
// dither.p (0 = full dither, 1 = gone) and calls dither.render(), so the exit is scrubbed and
// runs backward on the way up. The flicker comes from progress, not time: it shimmers while
// scrolling and holds still when the reader stops.

const SNOW = [255, 252, 250];
const CLAY_1 = [234, 211, 203];
export const BAYER_4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** CSS px per dither cell, the same for every dither in the app (hero, cards, footer). */
export const DITHER_CELL = 2;
const CELL = DITHER_CELL;
const BLOCK = 2; // cells per flicker block side, so pixels drop out in small visible squares
const BAND = 0.2; // share of progress during which a block flickers before it is gone

/** 0 at the top left, 1 at the bottom right, eased so the copy side stays Snow. */
function warmth(x: number, y: number) {
  const t = (x * 0.6 + y * 0.4 - 0.3) / 0.7;
  const c = Math.min(1, Math.max(0, t));
  return c * c;
}

/** A small integer hash, as a number in [0, 1). */
export function hash(a: number, b: number) {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x27d4eb2f);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export const dither = { p: 0, render: () => {} };

export function Dither() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let img: ImageData | null = null;
    let clay = new Int32Array(0); // byte offsets of the clay cells
    let order = new Float32Array(0); // when each clay cell's block leaves, 0 to 1
    let blockId = new Int32Array(0);
    let drawn = -1;

    const render = () => {
      if (!img) return;
      const p = dither.p;
      if (p === drawn) return;
      drawn = p;
      // q sweeps from -BAND to 1, so every block passes fully through its flicker band.
      const q = p * (1 + BAND) - BAND;
      const tick = Math.floor(p * 260);
      const d = img.data;
      for (let k = 0; k < clay.length; k++) {
        const u = (order[k] - q) / BAND;
        const on = u >= 1 || (u > 0 && hash(blockId[k], tick) < u);
        const [r, g, b] = on ? CLAY_1 : SNOW;
        const i = clay[k];
        d[i] = r;
        d[i + 1] = g;
        d[i + 2] = b;
      }
      ctx.putImageData(img, 0, 0);
    };

    const build = () => {
      const w = Math.ceil(canvas.clientWidth / CELL);
      const h = Math.ceil(canvas.clientHeight / CELL);
      if (!w || !h) return;
      canvas.width = w;
      canvas.height = h;
      img = ctx.createImageData(w, h);
      const d = img.data;
      const cells: number[] = [];
      const orders: number[] = [];
      const blocks: number[] = [];
      const bw = Math.ceil(w / BLOCK);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          // Scaled down so the densest corner is about half clay: "light", not heavy.
          const t = warmth(x / w, y / h) * 0.55;
          const isClay = t > (BAYER_4[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
          const [r, g, b] = isClay ? CLAY_1 : SNOW;
          d[i] = r;
          d[i + 1] = g;
          d[i + 2] = b;
          d[i + 3] = 255;
          if (isClay) {
            const block = Math.floor(y / BLOCK) * bw + Math.floor(x / BLOCK);
            cells.push(i);
            blocks.push(block);
            // Mostly random, with the light edge near the copy going first and the dense corner last.
            orders.push(0.72 * hash(block, 7) + 0.28 * Math.min(1, t / 0.55));
          }
        }
      }
      clay = Int32Array.from(cells);
      order = Float32Array.from(orders);
      blockId = Int32Array.from(blocks);
      drawn = -1;
      render();
    };

    dither.render = render;
    let frame = 0;
    const rebuild = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(build);
    };
    rebuild();
    const ro = new ResizeObserver(rebuild);
    ro.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      dither.render = () => {};
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-dither=""
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ imageRendering: "pixelated" }}
    />
  );
}
