"use client";

// The talking mark (v3, matches the Dec 17 design canvas): Bridge's chat avatar, with moods.
//
// The towers are the upper face, the reflection pieces are the jaw, the gap between them is the mouth.
//   rest      the exact mark, perfectly still. Every mood returns here.
//   smile     flat across the middle, the ends curl up: the towers' outer wing tips lift and the two
//             jaw pieces tip up at their outer ends. Pieces stay rigid and round ("bubbly"), and the
//             mark puffs a touch. Plays once, then settles back to rest.
//   thinking  a slight sway both ways while the pieces pulse at random. Only while really waiting.
//   speaking  a warm smile that parts gently with the words (real audio loudness, or a syllable
//             rhythm while text streams). No big jaw, no sway.
//   warning   "heads up, your turn": puffs up, turns Spectrum blue, the mouth closes, the brows lift
//             once and hold while the chat waits for input. Never red, never on or near the 911 card.
// Never frowns: the smile bend is clamped at 0 or more.
//
// Between moods: each change starts with a soft "breath" (a kick to the puff spring, in then out),
// and every part glides to its new place on its own spring, so nothing snaps.
// Fluidity: every value is a critically damped spring stepped by real elapsed time, so it feels the
// same at 30, 60 or 120 fps and never bounces. Reduced motion or `paused`: still poses only.

import { useEffect, useRef } from "react";
import { COLOR } from "@/lib/colors";
import { MARK_D } from "@/components/ui/Mark";

export type Mood = "rest" | "smile" | "thinking" | "speaking" | "warning";

/* ---------- geometry ---------- */

type Seg = { c: "M" | "L" | "Q" | "Z"; p: number[] };
type Piece = { segs: Seg[]; cx: number; cy: number };

function parsePiece(d: string): Piece {
  const segs: Seg[] = [];
  let cur: Seg | null = null;
  for (const t of d.match(/[MLQZ]|-?\d*\.?\d+/g) ?? []) {
    if (/[MLQZ]/.test(t)) {
      cur = { c: t as Seg["c"], p: [] };
      segs.push(cur);
    } else if (cur) {
      if (cur.c === "L" && cur.p.length === 2) {
        cur = { c: "L", p: [] };
        segs.push(cur);
      }
      cur.p.push(Number(t));
    }
  }
  const xs = segs.flatMap((s) => s.p.filter((_, i) => i % 2 === 0));
  const ys = segs.flatMap((s) => s.p.filter((_, i) => i % 2 === 1));
  return { segs, cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2 };
}

// [0] left tower, [1] right tower, [2] left jaw, [3] right jaw (the heart's lower half).
const PIECES = MARK_D.split(/(?=M)/).map((s) => parsePiece(s.trim()));

const KEYS = ["jawL", "jawR", "smile", "brow", "close", "s0", "s1", "s2", "s3", "tilt", "lift", "squash", "blue", "puff"] as const;
type Key = (typeof KEYS)[number];
type Face = Record<Key, number>;
const zero = (): Face => Object.fromEntries(KEYS.map((k) => [k, 0])) as Face;

// Spring speed per value (higher is quicker). The jaw is quick like speech; the smile is slow like a face.
const OMEGA: Face = { jawL: 14, jawR: 14, smile: 5, brow: 12, close: 14, s0: 10, s1: 10, s2: 10, s3: 10, tilt: 4, lift: 9, squash: 12, blue: 9, puff: 9 };

/** One critically damped spring step, exact for any dt. */
function step(x: number, v: number, target: number, w: number, dt: number): [number, number] {
  const e = Math.exp(-w * dt);
  const d = x - target;
  const c = v + w * d;
  return [target + (d + c * dt) * e, (v - w * c * dt) * e];
}

const smoothstep = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

function piecePath(i: number, f: Face): string {
  const { segs, cx, cy } = PIECES[i];
  const lower = i >= 2;
  const jaw = i === 2 ? f.jawL : i === 3 ? f.jawR : 0;
  const swell = f[`s${i}` as Key];
  const s = 1 + 0.16 * swell;
  const sm = Math.max(0, f.smile); // never a frown
  const P = 1 + 0.045 * f.puff;
  const rad = (f.tilt * Math.PI) / 180;
  const cs = Math.cos(rad);
  const sn = Math.sin(rad);
  return segs
    .map((seg) => {
      if (seg.c === "Z") return "Z";
      const pts: string[] = [];
      for (let k = 0; k < seg.p.length; k += 2) {
        let x = cx + (seg.p[k] - cx) * s;
        let y = cy + (seg.p[k + 1] - cy) * s - 3.5 * swell;
        const u = (x - 60) / 48;
        const e = Math.max(0, Math.abs(u) - 0.4) / 0.6;
        if (lower) {
          y = 60 + (y - 60) * (1 - 0.25 * f.squash);
          // Smile: one soft U; the jaw dips a little in the middle (a small open gap) and
          // lifts toward the towers at the corners, like cheeks.
          y -= sm * (10 * u * u + 4 * e * e + 1 - 3.5 * (1 - u * u) * Math.exp(-Math.max(0, y - 62) / 14));
          y += 13 * jaw * (1 - f.close) - 1.8 * f.close;
        } else {
          y -= sm * (7 * u * u + 3 * e * e) * Math.exp(-Math.abs(y - 58) / 60);
          y -= f.brow;
        }
        // Corners pull a touch outward as well as up (the cheek muscle pulls up and out).
        x = 60 + (x - 60) * (1 + 0.03 * sm * Math.exp(-Math.abs(y - 60) / 14));
        y -= f.lift;
        x = 60 + (x - 60) * P;
        y = 47 + (y - 47) * P;
        const dx = x - 60;
        const dy = y - 47;
        pts.push(`${(60 + dx * cs - dy * sn).toFixed(2)},${(47 + dx * sn + dy * cs).toFixed(2)}`);
      }
      return seg.c + pts.join(" ");
    })
    .join(" ");
}

/** Mix the mark's clay with Spectrum blue for the "your turn" mood. */
function mix(a: string, b: string, t: number) {
  const h = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [h(a), h(b)];
  const k = Math.max(0, Math.min(1, t));
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(",")})`;
}

/* ---------- drivers ---------- */

const analysers = new WeakMap<HTMLAudioElement, { ctx: AudioContext; analyser: AnalyserNode }>();
function analyserFor(audio: HTMLAudioElement) {
  let s = analysers.get(audio);
  if (!s) {
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.5;
    ctx.createMediaElementSource(audio).connect(analyser); // only once per element, hence the cache
    analyser.connect(ctx.destination);
    s = { ctx, analyser };
    analysers.set(audio, s);
  }
  if (s.ctx.state === "suspended") void s.ctx.resume();
  return s.analyser;
}

function seeded(seed: number) {
  let r = seed;
  return () => (r = (r * 16807) % 2147483647) / 2147483647;
}

/** A speech-like rhythm for text: syllables of uneven length and strength, short pauses between words. */
function textVoice(seed: number) {
  const rand = seeded(seed);
  let until = 0;
  let level = 0;
  return (t: number) => {
    if (t >= until) {
      const pause = rand() < 0.18;
      until = t + (pause ? 0.16 + rand() * 0.2 : 0.11 + rand() * 0.15);
      level = pause ? 0 : 0.35 + rand() * 0.6;
    }
    return level;
  };
}

/** The still pose for each mood (reduced motion or paused). */
function pose(mood: Mood): Face {
  const f = zero();
  if (mood === "smile") Object.assign(f, { smile: 1, lift: 2, puff: 0.25 });
  if (mood === "thinking") Object.assign(f, { smile: 0.25, close: 0.5 });
  if (mood === "speaking") Object.assign(f, { smile: 0.7, puff: 0.15 });
  if (mood === "warning") Object.assign(f, { close: 1, squash: 0.5, brow: 2, blue: 1, puff: 0.7 });
  return f;
}

/* ---------- component ---------- */

export function TalkingMark({
  mood = "rest",
  audio,
  size = 48,
  color = COLOR.clay,
  label = "Bridge",
  paused = false,
}: {
  mood?: Mood;
  /** While speaking, follow this playing audio's loudness; otherwise a text rhythm. */
  audio?: HTMLAudioElement | null;
  size?: number;
  color?: string;
  label?: string;
  /** A Pause motion control (WCAG 2.2.2): shows the still pose. */
  paused?: boolean;
}) {
  const refs = useRef<(SVGPathElement | null)[]>([]);
  const state = useRef({ x: zero(), v: zero() });
  const prevMood = useRef<Mood>(mood);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = (f: Face) => {
      const fill = mix(color, COLOR.spectrum, f.blue);
      refs.current.forEach((el, i) => {
        if (!el) return;
        el.setAttribute("d", piecePath(i, f));
        el.setAttribute("fill", fill);
      });
    };

    if (reduce || paused) {
      const p = pose(mood);
      state.current = { x: p, v: zero() };
      draw(p);
      return;
    }

    // The soft breath that starts every change of mood.
    if (prevMood.current !== mood) {
      state.current.v.puff += 4;
      prevMood.current = mood;
    }

    const analyser = mood === "speaking" && audio ? analyserFor(audio) : null;
    const buf = analyser ? new Uint8Array(analyser.fftSize) : null;
    const voice = textVoice(7);
    const rand = seeded(11);
    let pulse = { until: 0, piece: 0, amp: 0, other: -1 };
    let lagged = 0;
    const t0 = performance.now();
    let last = t0;
    let raf = 0;

    const targets = (t: number): Face => {
      const f = zero();
      if (mood === "smile") {
        // Grow into the smile, hold it, then relax back to the exact mark (about 2.8 s, once; a slow onset reads as genuine).
        const k = smoothstep(t / 0.8) * (1 - smoothstep((t - 2.0) / 0.8));
        f.smile = k;
        f.lift = 2 * k;
        f.puff = 0.25 * k;
      }
      if (mood === "thinking") {
        if (t >= pulse.until) {
          pulse = { until: t + 0.35 + rand() * 0.45, piece: Math.floor(rand() * 4), amp: 0.55 + rand() * 0.45, other: rand() < 0.3 ? Math.floor(rand() * 4) : -1 };
        }
        f[`s${pulse.piece}` as Key] = pulse.amp;
        if (pulse.other >= 0) f[`s${pulse.other}` as Key] = 0.5;
        f.tilt = 3 * Math.sin(t * 1.4);
        f.smile = 0.25;
        f.close = 0.5;
      }
      if (mood === "speaking") {
        let level: number;
        if (analyser && buf) {
          analyser.getByteTimeDomainData(buf);
          let sum = 0;
          for (const b of buf) sum += ((b - 128) / 128) ** 2;
          level = Math.min(1, Math.max(0, (Math.sqrt(sum / buf.length) - 0.012) * 6.5));
        } else level = voice(t);
        const lv = level * 0.32;
        f.jawL = lv;
        lagged += (lv - lagged) * 0.25;
        f.jawR = lagged;
        f.smile = 0.7;
        f.lift = lv * 1.5;
        f.brow = lv * 1.2;
        f.puff = 0.15;
      }
      if (mood === "warning") {
        // Puff up, turn blue, close the mouth, lift the brows once, then hold until the chat gets its answer.
        const on = smoothstep(t / 0.3);
        const pop = t < 0.7 ? Math.max(0, Math.sin((t / 0.7) * Math.PI)) : 0;
        f.close = on;
        f.squash = 0.5 * on;
        f.brow = on * 2 + 2 * pop;
        f.blue = on;
        f.puff = on * (0.7 + 0.8 * pop);
      }
      return f;
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - t0) / 1000;
      const tg = targets(t);
      const { x, v } = state.current;
      let moving = mood === "thinking" || mood === "speaking" || (mood === "smile" && t < 3.4) || (mood === "warning" && t < 1.1);
      for (const k of KEYS) {
        [x[k], v[k]] = step(x[k], v[k], tg[k], OMEGA[k], dt);
        if (Math.abs(x[k] - tg[k]) > 0.002 || Math.abs(v[k]) > 0.002) moving = true;
      }
      x.smile = Math.max(0, x.smile);
      draw(x);
      if (moving) raf = requestAnimationFrame(frame);
      else {
        state.current = { x: { ...tg }, v: zero() };
        draw(tg); // land exactly on the pose (at rest: the exact mark)
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [mood, audio, paused, color]);

  // Room for the jaw, the lift and the sway, so nothing clips.
  return (
    <svg viewBox="4 -6 112 112" width={size} height={size} role="img" aria-label={label} data-mood={mood}>
      {PIECES.map((_, i) => (
        <path
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          fill={color}
          d={piecePath(i, zero())}
        />
      ))}
    </svg>
  );
}
