// Teach-back pictures: flat, simple, one idea each, in the brand's warm palette. No red (911 only).
// Drawn in code so they're easy to change after the usability tests. Decorative: the words beside each
// picture are the choice, so screen readers skip the picture.

import { COLOR } from "@/lib/colors";
import type { Pic } from "@/content/demo/teachback";

const ink = COLOR.shadowGrey;
const sw = { stroke: ink, strokeWidth: 2.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const SUN = "#E8A93B";
const MOON = "#F3E3B5";
const JUICE = "#F0A35E";
const WATER = "#DCDDFC";

function Sun({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const rays = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <g>
      {rays.map((a) => {
        const t = (a * Math.PI) / 180;
        return <line key={a} x1={cx + Math.cos(t) * (r + 3)} y1={cy + Math.sin(t) * (r + 3)} x2={cx + Math.cos(t) * (r + 7)} y2={cy + Math.sin(t) * (r + 7)} {...sw} strokeWidth={2} />;
      })}
      <circle cx={cx} cy={cy} r={r} fill={SUN} {...sw} strokeWidth={2} />
    </g>
  );
}

function Moon({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M10 0a10 10 0 1 0 10 13A8 8 0 0 1 10 0z" fill={MOON} {...sw} strokeWidth={2 / s} />;
}

function Bowl({ y = 40 }: { y?: number }) {
  return (
    <g>
      <path d={`M14 ${y}h36a18 14 0 0 1-36 0z`} fill={COLOR.tint} {...sw} />
      <path d={`M24 ${y - 6}c0-4 4-4 4-8M32 ${y - 6}c0-4 4-4 4-8`} fill="none" {...sw} strokeWidth={2} />
    </g>
  );
}

function Bed({ y = 40 }: { y?: number }) {
  return (
    <g>
      <rect x={10} y={y} width={44} height={10} rx={2} fill={COLOR.tint} {...sw} />
      <rect x={12} y={y - 7} width={14} height={8} rx={3} fill="#FFFFFF" {...sw} />
      <path d={`M26 ${y}h26v-4a3 3 0 0 0-3-3H26z`} fill={COLOR.clay} {...sw} />
      <path d={`M10 ${y - 12}v26M54 ${y + 10}v4`} fill="none" {...sw} />
    </g>
  );
}

const DRAW: Record<Pic, React.ReactNode> = {
  // Morning and evening, with a meal.
  meals: (
    <>
      <Sun cx={17} cy={14} r={6} />
      <Moon x={40} y={5} s={0.85} />
      <Bowl y={36} />
    </>
  ),
  morning: (
    <>
      <Sun cx={32} cy={30} r={10} />
      <line x1={8} y1={46} x2={56} y2={46} {...sw} />
      <rect x={8} y={47} width={48} height={10} fill={COLOR.snow} />
    </>
  ),
  bedtime: (
    <>
      <Moon x={38} y={4} s={0.9} />
      <Bed y={38} />
    </>
  ),
  // Something sweet: a glass of juice and a wrapped candy.
  sweet: (
    <>
      <path d="M12 18h20l-3 34H15z" fill="#FFFFFF" {...sw} />
      <path d="M14 30h16l-2 21H16z" fill={JUICE} />
      <path d="M12 18h20l-3 34H15z" fill="none" {...sw} />
      <path d="M26 18l6-10" fill="none" {...sw} />
      <path d="M38 38l-4-4v8zM58 38l4-4v8z" fill={COLOR.clay} {...sw} strokeWidth={2} transform="translate(-4 0)" />
      <ellipse cx={44} cy={38} rx={10} ry={7} fill={COLOR.clay} {...sw} />
      <path d="M40 35l8 6" fill="none" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  sleep: (
    <>
      <Bed y={40} />
      <path d="M38 10h8l-8 9h8M48 22h6l-6 7h6" fill="none" {...sw} strokeWidth={2} />
    </>
  ),
  water: (
    <>
      <path d="M20 12h24l-4 42H24z" fill="#FFFFFF" {...sw} />
      <path d="M22 26h20l-3 27H25z" fill={WATER} />
      <path d="M20 12h24l-4 42H24z" fill="none" {...sw} />
      <path d="M28 34c2-2 4 2 6 0" fill="none" stroke={COLOR.spectrum} strokeWidth={2} strokeLinecap="round" />
    </>
  ),
};

export function TeachPic({ pic, size = 64 }: { pic: Pic; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" data-pic={pic}>
      {DRAW[pic]}
    </svg>
  );
}
