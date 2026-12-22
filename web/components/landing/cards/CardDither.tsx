"use client";

import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";
import { useEffect, useRef } from "react";
import { whenNear } from "@/lib/near";
import { BAYER_4, DITHER_CELL, hash } from "@/components/ui/Dither";

// The hero's dither, reused as a veil over each card: cards that aren't picked sit
// under a clay dither, and the picked card's design clears, its pixels flickering away in small
// blocks the way the hero's dither leaves. Picking another card brings the veil back.

const CLAY = [120, 67, 67]; // #784343, the section's background, so the card sinks into it
const CELL = DITHER_CELL;
const BLOCK = 2;
const BAND = 0.25;
const DENSITY = 0.46; // light: the design shows through // share of the card under the veil when it is fully on

export function CardDither({ clear }: { clear: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef({ p: clear ? 1 : 0, render: () => {} });
  const first = useRef(true);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let img: ImageData | null = null;
    let cells = new Int32Array(0);
    let order = new Float32Array(0);
    let blockId = new Int32Array(0);

    const render = () => {
      if (!img) return;
      const p = state.current.p;
      const q = p * (1 + BAND) - BAND;
      const tick = Math.floor(p * 90);
      const d = img.data;
      for (let k = 0; k < cells.length; k++) {
        const u = (order[k] - q) / BAND;
        const on = u >= 1 || (u > 0 && hash(blockId[k], tick) < u);
        d[cells[k] + 3] = on ? 255 : 0;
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
      const list: number[] = [];
      const orders: number[] = [];
      const blocks: number[] = [];
      const bw = Math.ceil(w / BLOCK);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          // Dense over the design at the top, fading out toward the title at the bottom, so the
          // title stays readable on every card.
          const t = DENSITY * Math.max(0, 1 - (y / h) / 0.62);
          if (t <= (BAYER_4[(y % 4) * 4 + (x % 4)] + 0.5) / 16) continue;
          const i = (y * w + x) * 4;
          [d[i], d[i + 1], d[i + 2]] = CLAY;
          const block = Math.floor(y / BLOCK) * bw + Math.floor(x / BLOCK);
          list.push(i);
          blocks.push(block);
          orders.push(hash(block, 11));
        }
      }
      cells = Int32Array.from(list);
      order = Float32Array.from(orders);
      blockId = Int32Array.from(blocks);
      render();
    };

    state.current.render = render;
    // Drawn when the cards are about two screens away, not while the hero loads.
    return whenNear(
      canvas,
      () => {
        build();
        const ro = new ResizeObserver(build);
        ro.observe(canvas);
        return () => ro.disconnect();
      },
      2,
    );
  }, []);

  useEffect(() => {
    const s = state.current;
    if (first.current) {
      first.current = false;
      return;
    }
    const reduced = prefersReducedMotion();
    gsap.killTweensOf(s);
    if (reduced) {
      s.p = clear ? 1 : 0;
      s.render();
      return;
    }
    gsap.to(s, { p: clear ? 1 : 0, duration: clear ? 0.7 : 0.45, ease: "power1.inOut", onUpdate: s.render });
    return () => {
      gsap.killTweensOf(s);
    };
  }, [clear]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-card-dither=""
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ imageRendering: "pixelated" }}
    />
  );
}
