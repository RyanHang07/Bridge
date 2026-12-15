// Motion tokens for GSAP, the same values as the CSS tokens in app/globals.css
// (design/research/REPORT-interaction-motion.md). Keep the two in step.

/** Bridge out: enters. CSS: --ease-bridge-out. */
export const OUT = "cubic-bezier(0.2, 0.8, 0.2, 1)";
/** Bridge swap: swaps. CSS: --ease-bridge-swap. */
export const SWAP = "cubic-bezier(0.65, 0, 0.35, 1)";

/** Durations in seconds (GSAP). CSS: --duration-micro, -swap, -enter, -moment. */
export const DURATION = { micro: 0.15, swap: 0.25, enter: 0.45, moment: 1.2 } as const;

/** True when the visitor asked for less motion. Browser only. */
export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
