// Vine geometry for the hero scene. Pure maths, so the server and the browser draw the same thing.
//
// Scene space is 800 x 520. The mark (viewBox 12 12 96 70) sits at translate(212 102) scale(4),
// so it covers x 260 to 644, y 150 to 430. The horizon (the mark's gap, mark y 60) is y 342.
// The tall pieces have concave quarter arcs centred on their outer top corners, (260,150) and
// (644,150), radius about 127 to 134. The vine runs just inside those arcs (radius 120), so it
// hugs the clay without covering it; only some leaves and the garland cross onto the mark.

export const SCENE = { w: 800, h: 520 };
export const MARK_BOX = { x: 260, y: 150, w: 384, h: 280 };

type Pt = [number, number];
type Seg =
  | { k: "C"; p: [Pt, Pt, Pt, Pt] }
  | { k: "A"; c: Pt; r: number; a0: number; a1: number }; // degrees, screen space

const rad = (d: number) => (d * Math.PI) / 180;
const arcPt = (s: Extract<Seg, { k: "A" }>, t: number): Pt => {
  const a = rad(s.a0 + (s.a1 - s.a0) * t);
  return [s.c[0] + s.r * Math.cos(a), s.c[1] + s.r * Math.sin(a)];
};
const cubicPt = ([a, b, c, d]: [Pt, Pt, Pt, Pt], t: number): Pt => {
  const u = 1 - t;
  return [
    u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
    u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
  ];
};
const segPt = (s: Seg, t: number) => (s.k === "C" ? cubicPt(s.p, t) : arcPt(s, t));
const f = (n: number) => Math.round(n * 10) / 10;

function toPath(segs: Seg[]) {
  const start = segPt(segs[0], 0);
  let d = `M${f(start[0])} ${f(start[1])}`;
  for (const s of segs) {
    if (s.k === "C") {
      const [, b, c, e] = s.p;
      d += ` C${f(b[0])} ${f(b[1])} ${f(c[0])} ${f(c[1])} ${f(e[0])} ${f(e[1])}`;
    } else {
      const e = arcPt(s, 1);
      const sweep = s.a1 > s.a0 ? 1 : 0;
      const large = Math.abs(s.a1 - s.a0) > 180 ? 1 : 0;
      d += ` A${s.r} ${s.r} 0 ${large} ${sweep} ${f(e[0])} ${f(e[1])}`;
    }
  }
  return d;
}

/** Dense samples along the vine, with running length, for placing leaves and flowers. */
function sample(segs: Seg[]) {
  const pts: { x: number; y: number; s: number }[] = [];
  let len = 0;
  let prev: Pt | null = null;
  for (const seg of segs) {
    for (let i = 0; i <= 60; i++) {
      const p = segPt(seg, i / 60);
      if (prev) len += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
      pts.push({ x: p[0], y: p[1], s: len });
      prev = p;
    }
  }
  return { pts, len };
}

function at(smp: ReturnType<typeof sample>, frac: number) {
  const target = frac * smp.len;
  let i = smp.pts.findIndex((p) => p.s >= target);
  if (i < 1) i = 1;
  const a = smp.pts[i - 1];
  const b = smp.pts[i];
  return { x: b.x, y: b.y, angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI };
}

// Small seeded random, so leaves vary but never change between renders.
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export type Leaf = { x: number; y: number; rot: number; size: number; tone: 0 | 1; at: number };
export type Flower = { x: number; y: number; size: number; spin: number; at: number };
export type Vine = { id: string; d: string; len: number; leaves: Leaf[]; flowers: Flower[]; anchor?: number };

function build(id: string, segs: Seg[], seed: number, flowerAt: number[], gap = 22): Vine {
  const smp = sample(segs);
  const rand = rng(seed);
  const leaves: Leaf[] = [];
  let side = 1;
  for (let s = 10; s < smp.len - 6; s += gap + rand() * 6) {
    const p = at(smp, s / smp.len);
    leaves.push({
      x: f(p.x),
      y: f(p.y),
      rot: f(p.angle + side * (48 + rand() * 22)),
      size: f(0.75 + rand() * 0.5),
      tone: rand() > 0.55 ? 1 : 0,
      at: s / smp.len,
    });
    side *= -1;
  }
  const flowers = flowerAt.map((fr, i) => {
    const p = at(smp, fr);
    return { x: f(p.x), y: f(p.y), size: f(0.85 + ((i * 37) % 10) / 25), spin: (i * 53) % 72, at: fr };
  });
  return { id, d: toPath(segs), len: Math.round(smp.len), leaves, flowers };
}

// Main vine: climbs the left piece from the ground, drapes across both tops as a garland, and
// climbs down the right piece. Mirrored around x 452 (the mark's centre line).
const M = 904;
const mirror = (p: Pt): Pt => [M - p[0], p[1]];
const leftUp: Seg[] = [
  { k: "C", p: [[232, 343], [244, 333], [250, 306], [249.5, 273.5]] },
  { k: "A", c: [260, 150], r: 120, a0: 95, a1: -3 },
  { k: "C", p: [[379.8, 143.7], [392, 137], [407, 139], [420, 144]] },
];
// Deep swag between the tops: it hangs well down over the gap (bottom near y 225).
const garland: Seg = { k: "C", p: [[420, 144], [428, 226], [476, 226], [484, 144]] };
const rightDown: Seg[] = [
  { k: "C", p: [mirror([420, 144]), mirror([407, 139]), mirror([392, 137]), mirror([379.8, 143.7])] },
  { k: "A", c: [644, 150], r: 120, a0: 183, a1: 85 },
  { k: "C", p: [mirror([249.5, 273.5]), mirror([250, 306]), mirror([244, 333]), mirror([232, 343])] },
];

const MAIN = build("main", [...leftUp, garland, ...rightDown], 7, [0.22, 0.5, 0.83], 30);
const mainSmp = sample([...leftUp, garland, ...rightDown]);

/** Where along the main vine (0 to 1) a hanging strand starts, so it grows as the vine passes. */
function anchorOf(p: Pt) {
  let best = 0;
  let bestD = Infinity;
  for (const q of mainSmp.pts) {
    const d = Math.hypot(q.x - p[0], q.y - p[1]);
    if (d < bestD) {
      bestD = d;
      best = q.s;
    }
  }
  return best / mainSmp.len;
}

/** A strand that hangs from the main vine, swinging a little as it falls. Lengths differ on purpose. */
function strand(id: string, p: [Pt, Pt, Pt, Pt], seed: number): Vine {
  return { ...build(id, [{ k: "C", p }], seed, [1], 19), anchor: anchorOf(p[0]) };
}

export const VINES: Vine[] = [
  MAIN,
  // Runners along the ground line, growing outward from the mark's feet. Uneven on purpose.
  build("runner-left", [{ k: "C", p: [[232, 343], [176, 352], [118, 334], [30, 349]] }], 11, [0.62], 32),
  build("runner-right", [{ k: "C", p: [mirror([232, 343]), [726, 351], [760, 337], [790, 346]] }], 13, [], 32),
  // Just three strands dangle, all different lengths: a long one over the left face, one from the
  // swag, and a short one on the right.
  strand("hang-left", [[364, 208], [358, 236], [372, 262], [364, 292]], 29),
  strand("tendril", [[452, 204], [448, 220], [457, 232], [451, 250]], 17),
  strand("hang-right", [[575.2, 248.3], [579, 260], [569, 270], [574, 282]], 31),
];

/** Where the four birds land (feet), in scene space. */
// Intentionally uneven (Ryan's marked spots, Dec 14): all four sit on the vine at different heights,
// two per side but never mirrored. Each sits on the inside of a concave curve, so Snow is behind it.
// Arc points: left curve centre (260,150), right curve centre (644,150), radius 120.
export const PERCH = {
  mom: { x: 398, y: 138.2, scale: 1, tilt: -3 }, // left top
  kevin: { x: 316.6, y: 258.4, scale: 0.88, tilt: -10 }, // low on the left curve; feet on the stem (was 5.6 units off)
  dad: { x: 543, y: 215, scale: 1.1, tilt: 8 }, // midway down the right curve (147 degrees)
  ba: { x: 630, y: 268, scale: 0.8, tilt: 4 }, // right corner, where the curve meets the arm
};
