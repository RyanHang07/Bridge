"use client";

// Pieces both shells share: the demo (/app) and your own note (/app/own).

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";

export function useMedia(query: string) {
  return useSyncExternalStore(
    (fn) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", fn);
      return () => m.removeEventListener("change", fn);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const ring = "focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_var(--color-spectrum)]";

/** One side, with who it belongs to above it. */
export function Side({ side, title, children, className = "" }: { side: "you" | "loved-one"; title: string; children: ReactNode; className?: string }) {
  return (
    <div data-side={side} className={`min-w-0 ${className}`}>
      <p aria-hidden="true" className="mb-2 short:mb-1 text-center text-[14px] font-semibold text-shadow-grey max-md:hidden">
        {title}
      </p>
      {children}
    </div>
  );
}

/** When a side shows a new screen: back to the top, and keep keyboard focus inside that side. */
export function useScreenChange(stage: React.RefObject<HTMLElement | null>, side: string, key: string, playing: React.RefObject<boolean>) {
  const last = useRef(key);
  useEffect(() => {
    if (last.current === key) return;
    last.current = key;
    const box = stage.current?.querySelector<HTMLElement>(`[data-side="${side}"] [data-screen]`);
    if (!box) return;
    box.scrollTop = 0;
    // The button that was pressed is gone, so focus fell back to the page.
    if (!playing.current && document.activeElement === document.body) box.focus({ preventScroll: true });
  }, [stage, side, key, playing]);
}
