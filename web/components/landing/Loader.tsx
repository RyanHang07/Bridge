"use client";

import { gsap, useGSAP } from "@/lib/gsap";
import { OUT, SWAP, prefersReducedMotion } from "@/lib/motion";
import { useRef } from "react";
import { loaderStore, scroller, session } from "@/components/landing/loaderStore";
import { MARK_RATIO, MarkSvg } from "@/components/ui/Mark";

// The loader mark is drawn at full hero size and scaled down, so flying up into the hero
// only ever scales it toward 1: it stays sharp the whole way.
const DRAWN_W = 480;
const LOADING_W = 104;
const MIN_SHOW = 0.7; // seconds, so the mark registers before it moves

/**
 * Fresh page load: the Bridge mark sits centre screen on Snow. When the page is ready:
 * - if the hero's mark is on screen at the top of the page, the loader mark flies into it
 *   (same size, same spot) and the page shows through around it, so it reads as one object;
 * - anywhere else (scrolled down on reload, another page, reduced motion), it just fades
 *   and the content fades in.
 * Client-side navigations skip it.
 */
export function Loader() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const overlay = root.current!;
      const mark = overlay.querySelector<HTMLElement>("[data-loader-mark]")!;
      const bg = overlay.querySelector<HTMLElement>("[data-loader-bg]")!;
      const done = (how: "flew" | "faded") => {
        session.loaderPlayed = true;
        if (loaderStore.get() === "loading") loaderStore.set(how);
        gsap.set(overlay, { autoAlpha: 0, display: "none" });
        scroller.lenis?.start();
      };

      if (session.loaderPlayed) {
        done("faded");
        return;
      }

      const reduced = prefersReducedMotion();
      gsap.set(mark, { scale: LOADING_W / DRAWN_W, transformOrigin: "50% 50%" });
      scroller.lenis?.stop();

      // A slow breath while the page gets ready (fonts, layout).
      const breath = reduced
        ? null
        : gsap.to(mark, { scale: (LOADING_W / DRAWN_W) * 1.04, duration: 0.9, ease: "sine.inOut", yoyo: true, repeat: -1 });

      let cancelled = false;
      const ready = Promise.all([
        document.fonts.ready,
        new Promise((r) => setTimeout(r, reduced ? 150 : MIN_SHOW * 1000)),
      ]);

      ready.then(() => {
        if (cancelled) return;
        breath?.kill();
        const target = document.querySelector<HTMLElement>("[data-loader-target]");
        const t = target?.getBoundingClientRect();
        const atHero =
          !reduced && t && window.scrollY < 4 && t.width > 0 && t.top >= 0 && t.bottom <= window.innerHeight;

        if (!atHero || !target || !t) {
          gsap
            .timeline({ onComplete: () => done("faded") })
            .to(mark, { autoAlpha: 0, scale: (LOADING_W / DRAWN_W) * 0.94, duration: 0.25, ease: SWAP })
            .to(bg, { autoAlpha: 0, duration: 0.45, ease: OUT }, 0.1);
          return;
        }

        // Fly: the hero's own mark hides while the loader mark travels into its exact box.
        const m = mark.getBoundingClientRect();
        const scale = t.width / DRAWN_W;
        gsap.set(target, { autoAlpha: 0 });
        gsap
          .timeline({
            onComplete: () => {
              gsap.set(target, { autoAlpha: 1 });
              done("flew");
            },
          })
          .to(mark, {
            x: t.left + t.width / 2 - (m.left + m.width / 2),
            y: t.top + t.height / 2 - (m.top + m.height / 2),
            scale,
            duration: 1.1,
            ease: SWAP,
          })
          .to(bg, { autoAlpha: 0, duration: 0.8, ease: OUT }, 0.2)
          // Hand over a little before landing, so the vines start growing as the mark settles.
          .call(() => loaderStore.set("flew"), [], 0.8);
      });

      return () => {
        cancelled = true;
      };
    },
    { scope: root },
  );

  return (
    <div ref={root} data-loader="" aria-hidden="true" className="fixed inset-0 z-[100] overflow-hidden">
      <div data-loader-bg="" className="absolute inset-0 bg-snow" />
      {/* Centred by margins, not grid: the mark's box is wider than a phone, and grid would push it right. */}
      <div
        data-loader-mark=""
        className="absolute top-1/2 left-1/2"
        style={{ width: DRAWN_W, height: DRAWN_W * MARK_RATIO, marginLeft: -DRAWN_W / 2, marginTop: (-DRAWN_W * MARK_RATIO) / 2, transform: `scale(${LOADING_W / DRAWN_W})` }}
      >
        <MarkSvg className="h-full w-full" />
      </div>
      <noscript>
        <style>{"[data-loader]{display:none!important}"}</style>
      </noscript>
    </div>
  );
}
