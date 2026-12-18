// Phone layout helpers for JS. The same breakpoint as Tailwind's `max-md:` (under 768 px).
// Browser only.

export const isPhone = () => window.matchMedia("(max-width: 767.98px)").matches;

/**
 * A CSS viewport height in px. On phones the browser bar slides away, so `innerHeight` changes
 * while scrolling; these don't. "lvh" is the screen with the bar hidden, "svh" with it showing.
 */
export function viewportPx(unit: "lvh" | "svh") {
  const probe = document.createElement("div");
  probe.style.cssText = `position:absolute;visibility:hidden;width:0;height:100${unit}`;
  document.body.append(probe);
  const h = probe.offsetHeight;
  probe.remove();
  return h;
}
