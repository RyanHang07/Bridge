// Tiny shared state between the loader and the scene, so they can hand the mark over.
// "loading": the loader is up. "flew": the loader mark flew into the hero's mark slot.
// "faded": the page was not at the hero (or motion is reduced), so the loader just faded.

import type Lenis from "lenis";

export type LoaderState = "loading" | "flew" | "faded";

let state: LoaderState = "loading";
const listeners = new Set<(s: LoaderState) => void>();

export const loaderStore = {
  get: () => state,
  set(next: LoaderState) {
    state = next;
    listeners.forEach((l) => l(next));
  },
  /** Calls back once the loader is done (right away if it already is). Returns an unsubscribe. */
  onDone(cb: (s: Exclude<LoaderState, "loading">) => void) {
    if (state !== "loading") {
      cb(state);
      return () => {};
    }
    const l = (s: LoaderState) => {
      if (s !== "loading") {
        listeners.delete(l);
        cb(s);
      }
    };
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

/**
 * Runs `setup` in its own task while the loader still covers the page, so the page's start-up isn't
 * one long block that freezes a phone. With no loader up (client navigation) it runs right away.
 * `now()` runs it if it hasn't yet; `cancel()` is for cleanup.
 */
export function behindLoader(setup: () => void) {
  let done = false;
  const now = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    setup();
  };
  const timer = state === "loading" ? window.setTimeout(now) : undefined;
  if (state !== "loading") now();
  return {
    now,
    cancel: () => {
      done = true;
      clearTimeout(timer);
    },
  };
}

/** The page's Lenis instance (null under reduced motion), for anchor links and the loader. */
export const scroller: { lenis: Lenis | null } = { lenis: null };

/** True once the loader has played in this page load; client navigations skip it. */
export const session = { loaderPlayed: false };
