"use client";

// The page transition (Ryan, Dec 18): a slanted edge dithers the screen to clay, the mark sits in Snow
// for a beat, then the same edge clears to show the next page. One place handles every link between
// pages; links within a page, new tabs and Back are left alone.
// HOLD is a chosen pause, not a loading message: nothing on screen says it's working.
// Reduced motion: no wipe, the page just changes.

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { scroller, session } from "@/components/landing/loaderStore";
import { BAYER_4 } from "@/components/ui/Dither";
import { MARK_D, MARK_RATIO } from "@/components/ui/Mark";
import { COLOR } from "@/lib/colors";
import { prefersReducedMotion } from "@/lib/motion";

/** Seconds. HOLD is the least time the mark stays up; a slow page keeps it up longer. */
const COVER = 0.5;
const HOLD = 0.5;
const REVEAL = 0.55;
/** After this long without the new page, load it the plain way. */
const GIVE_UP = 8;

const CELL = 4; // CSS px, the same small squares the hero's dither flickers in
const SLANT = 0.55; // how far the edge leans: sideways px per px of height
const BAND = 0.3; // share of the sweep the dithered edge takes up
const CLAY = 0xff434378; // COLOR.clay, as little-endian ABGR
const MARK_W = 176;
const ROOM = 96; // px kept above a section a link points to

const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

/** Sizes both canvases to the window and returns a painter. `p` is how far the edge has crossed. */
function prepare(cover: HTMLCanvasElement, mark: HTMLCanvasElement) {
  const ctx = cover.getContext("2d");
  const ink = mark.getContext("2d");
  if (!ctx || !ink) return null;
  const w = Math.ceil(window.innerWidth / CELL);
  const h = Math.ceil(window.innerHeight / CELL);
  cover.width = w;
  cover.height = h;
  cover.style.width = `${w * CELL}px`;
  cover.style.height = `${h * CELL}px`;
  const img = ctx.createImageData(w, h);
  const px = new Uint32Array(img.data.buffer);

  // When the edge reaches each cell, 0 to 1: position along the slant, plus the dither pattern.
  const order = new Float32Array(w * h);
  const span = w + h * SLANT;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) order[y * w + x] = ((x + (h - y) * SLANT) / span) * (1 - BAND) + ((BAYER_4[(y % 4) * 4 + (x % 4)] + 0.5) / 16) * BAND;

  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const mw = MARK_W;
  const mh = MARK_W * MARK_RATIO;
  const left = (window.innerWidth - mw) / 2;
  const top = (window.innerHeight - mh) / 2;
  mark.width = Math.round(mw * dpr);
  mark.height = Math.round(mh * dpr);
  Object.assign(mark.style, { width: `${mw}px`, height: `${mh}px`, left: `${left}px`, top: `${top}px` });
  const shape = new Path2D(MARK_D);

  return (p: number, covering: boolean) => {
    for (let i = 0; i < px.length; i++) px[i] = order[i] <= p === covering ? CLAY : 0;
    ctx.putImageData(img, 0, 0);
    // The mark shows only where there is clay behind it, so it dithers in and out with the edge.
    ink.setTransform(1, 0, 0, 1, 0, 0);
    ink.globalCompositeOperation = "copy";
    ink.imageSmoothingEnabled = false;
    ink.drawImage(cover, left / CELL, top / CELL, mw / CELL, mh / CELL, 0, 0, mark.width, mark.height);
    const k = mark.width / 96;
    ink.setTransform(k, 0, 0, k, -12 * k, -12 * k);
    ink.globalCompositeOperation = "source-in";
    ink.fillStyle = COLOR.snow;
    ink.fill(shape);
  };
}

/** Runs `paint` from 0 to 1. Timers finish it even if the tab goes to the background. */
function sweep(seconds: number, paint: (p: number) => void) {
  return new Promise<void>((resolve) => {
    const t0 = performance.now();
    let over = false;
    const end = () => {
      if (over) return;
      over = true;
      paint(1);
      resolve();
    };
    const frame = () => {
      if (over) return;
      const t = (performance.now() - t0) / 1000 / seconds;
      if (t >= 1) return end();
      paint(ease(Math.max(0, t)));
      requestAnimationFrame(frame);
    };
    frame();
    setTimeout(end, seconds * 1000 + 250);
  });
}

/** Offsets, not the box on screen: a heading still waiting to rise in would be measured too low. */
function toSection(el: HTMLElement) {
  let y = -ROOM;
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
  if (scroller.lenis) scroller.lenis.scrollTo(Math.max(0, y), { immediate: true, force: true });
  else window.scrollTo(0, Math.max(0, y));
}

export function PageWipe() {
  const root = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLCanvasElement>(null);
  const mark = useRef<HTMLCanvasElement>(null);
  const arrived = useRef<(() => void) | null>(null);
  const busy = useRef(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    arrived.current?.();
    arrived.current = null;
  }, [pathname]);

  useEffect(() => {
    const go = async (url: URL) => {
      const el = root.current!;
      const href = url.pathname + url.search + url.hash;
      busy.current = true;
      router.prefetch(url.pathname);
      el.style.display = "block";
      const paint = prepare(cover.current!, mark.current!);
      if (paint) await sweep(COVER, (p) => paint(p, true));
      // The wipe already showed the mark, so the landing page's own loader sits this one out.
      session.loaderPlayed = true;
      const there = new Promise<boolean>((r) => (arrived.current = () => r(true)));
      const least = wait(HOLD);
      router.push(href);
      if (!(await Promise.race([there, wait(GIVE_UP).then(() => false)]))) {
        window.location.assign(href);
        return;
      }
      await least;
      // Let the new page finish its first, heaviest frame under the cover.
      await Promise.race([new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), wait(0.3)]);
      // A link to a section: go there again now that the page has its real height.
      const section = url.hash ? document.getElementById(decodeURIComponent(url.hash.slice(1))) : null;
      if (section) toSection(section);
      if (paint) await sweep(REVEAL, (p) => paint(p, false));
      el.style.display = "none";
      busy.current = false;
    };

    // Capture phase on window: this runs before Next's own link handler, which then steps aside.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      if (busy.current) return e.preventDefault();
      if (prefersReducedMotion() || document.hidden) return;
      e.preventDefault();
      void go(url);
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [router]);

  return (
    <div ref={root} data-page-wipe="" aria-hidden="true" className="fixed inset-0 z-[110] overflow-hidden" style={{ display: "none" }}>
      <canvas ref={cover} className="absolute top-0 left-0 max-w-none" style={{ imageRendering: "pixelated" }} />
      <canvas ref={mark} className="absolute max-w-none" />
    </div>
  );
}
