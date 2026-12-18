// The hand-off from How it works into the card row (Ryan's sketch, Dec 14). Shared by the hero
// timeline and the card row, so their two scrubbed timelines line up to the same scroll.
//
// Layers, top to bottom:
//   1. Snow: the hero's page. The last How it works window (clay, behind the phone) expands into
//      a hole that opens the whole page, slowest at the top left.
//   2. The phone, which drops away quickly with Bà's screen still on it; and the small cards,
//      which slide in from the left as one evenly spaced train, under the snow.
//   3. Clay: the card section's own background, pinned under the hero for the whole hand-off.
//   Then the content panel comes up from the bottom (the arch in the sketch) and the first
//   card's content rises in.
//
// Times are seconds on the hero timeline from the start of the hand-off.

import { viewportPx } from "@/lib/viewport";

export const VH_PER_SECOND = 30; // scroll per timeline second, in vh

export const HANDOFF = {
  length: 3.0,
  hole: [0.1, 1.5], // the clay window expands over the snow
  drop: [0.35, 0.55], // the phone drops away, fast
  cards: [0.3, 1.3], // the cards slide in as a train, stopping as the clay finishes opening (hole end 1.6)
  panel: [1.6, 0.8], // the content panel comes up from the bottom
  rise: [1.75, 0.8], // the first card's content rises in, while the panel is still settling
} as const;

/** The hand-off's scroll length in px (the card row sits under the hero for this long). */
export const handoffPx = () => (HANDOFF.length * VH_PER_SECOND * viewportPx("lvh")) / 100;
