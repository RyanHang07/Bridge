"use client";

import { gsap, ScrollTrigger } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";
import Lenis from "lenis";
import { useEffect } from "react";
import { scroller } from "@/components/landing/loaderStore";

/**
 * Lenis smooth scroll, driven by GSAP's ticker so ScrollTrigger and Lenis share one clock
 * (no double requestAnimationFrame, no drift between the scrubbed scene and the scroll).
 * Off under reduced motion: native scroll then. Never locks scroll except during the
 * ~1 s loader hand-off, so the mark's landing spot can't move under it.
 */
export function SmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, anchors: true, autoRaf: false });
    scroller.lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(raf);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
      scroller.lenis = null;
    };
  }, []);
  return null;
}
