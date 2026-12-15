// One bird, drawn facing right with its feet at (0, 0). Flat Spectrum Blue tones, no outlines.
// About 36 x 24 scene units. Layers, outside in, so scroll, arrival and idle never fight:
//   [data-bird-scroll]  scroll beat 1 (flies away, comes back on scroll up)
//   [data-bird-arrive]  arrival on load (flight path in)
//   [data-bird-body]    idle (small settle, head turn)
//   [data-wing]         flap; rotates about the shoulder

import { COLOR } from "@/lib/colors";

export const BIRD = {
  body: COLOR.spectrum,
  wing: "#3838D6",
  wingFar: "#2E2EB8",
  belly: "#7C7CFF",
  dark: "#22227A", // beak, legs
  eye: "#14143A",
};

export function Bird({
  name,
  x,
  y,
  flip = false,
  scale = 1,
  tilt = 0,
}: {
  name: string;
  x: number;
  y: number;
  flip?: boolean;
  scale?: number;
  tilt?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale}) rotate(${tilt})`}>
      <g data-bird-scroll={name}>
        <g data-bird-arrive={name}>
          <g data-bird-body={name}>
            {/* Far wing: only shows in flight, tucked behind the body at rest. */}
            <path
              data-wing-far={name}
              d="M1 -13 C-3 -17 -9 -19 -14 -18 C-9 -14 -4 -12 1 -11 Z"
              fill={BIRD.wingFar}
              opacity="0"
            />
            {/* Legs */}
            <g data-legs={name} fill="none" stroke={BIRD.dark} strokeWidth="1.1" strokeLinecap="round">
              <path d="M-1.5 -4.5 L-2.5 0 M2 -4.5 L2.5 0" />
              <path d="M-4.5 0 L-0.5 0 M0.5 0 L4.5 0" strokeWidth="0.9" />
            </g>
            {/* Tail: three feathers */}
            <path d="M-11 -9.5 L-23 -15.5 L-21.5 -11.5 L-24.5 -9.5 L-21 -8.2 L-22.5 -5.2 L-10.5 -6.2 Z" fill={BIRD.wing} />
            {/* Body, tilted slightly up at the front */}
            <ellipse cx="-1.5" cy="-10" rx="11.5" ry="7" transform="rotate(-14 -1.5 -10)" fill={BIRD.body} />
            {/* Belly */}
            <path d="M-6 -5.4 C-1 -3.6 5 -4.6 8.6 -9.4 C6.5 -6.2 1.5 -4.8 -6 -5.4 Z" fill={BIRD.belly} />
            <path d="M-7 -5 C-2 -2.8 5.6 -4 9.4 -10 C9 -6.8 4.5 -3.4 -1 -3.2 C-3.4 -3.2 -5.4 -3.8 -7 -5 Z" fill={BIRD.belly} />
            {/* Head */}
            <g data-head={name}>
              <circle cx="8.6" cy="-17" r="5.4" fill={BIRD.body} />
              <path d="M13.4 -18.4 L18.6 -16.9 L13.5 -15.3 Z" fill={BIRD.dark} />
              <circle cx="10.4" cy="-18.1" r="1.05" fill={BIRD.eye} />
            </g>
            {/* Near wing, folded along the back at rest */}
            <path
              data-wing={name}
              d="M2 -13.5 C-2 -16.5 -10 -16 -17 -10.5 C-13.5 -9 -10 -8.6 -7 -9 C-3.5 -9.4 -0.5 -10.6 2 -11.6 Z"
              fill={BIRD.wing}
            />
          </g>
        </g>
      </g>
    </g>
  );
}
