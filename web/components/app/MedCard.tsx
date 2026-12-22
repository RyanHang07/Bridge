// The medication card: each medicine named 3 ways (what it's for · what it looks like · its name),
// with an illustrated, synthetic pill. Never claims a real pill's look.

import type { ReactNode } from "react";
import { SourceLine } from "./ui";

/** Illustrated pill. Shapes are examples, labelled as such wherever they appear. */
export function Pill({ shape, color = "#FFFFFF", size = 72 }: { shape: "oval" | "round"; color?: string; size?: number }) {
  const h = shape === "oval" ? size * 0.5 : size * 0.72;
  const w = shape === "oval" ? size : size * 0.72;
  return (
    <svg width={w} height={h + 8} viewBox={`0 0 ${w} ${h + 8}`} aria-hidden="true">
      <ellipse cx={w / 2} cy={h + 3} rx={w * 0.42} ry={3.5} fill="#292526" opacity="0.08" />
      {shape === "oval" ? (
        <>
          <rect x="1" y="1" width={w - 2} height={h - 2} rx={(h - 2) / 2} fill={color} stroke="#D9CCC7" strokeWidth="1.5" />
          <rect x="5" y="4" width={w - 10} height={h * 0.32} rx={h * 0.16} fill="#FFFFFF" opacity="0.7" />
          <path d={`M${w / 2} ${h * 0.22}V${h * 0.78}`} stroke="#D9CCC7" strokeWidth="1.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx={w / 2} cy={h / 2} r={h / 2 - 1} fill={color} stroke="#D9CCC7" strokeWidth="1.5" />
          <ellipse cx={w / 2} cy={h * 0.32} rx={h * 0.3} ry={h * 0.13} fill="#FFFFFF" opacity="0.7" />
        </>
      )}
    </svg>
  );
}

/** "ba" is the loved one's own screen; "mini" is the small phone on the landing page. */
const SIZES = {
  family: { top: "gap-4 px-4 py-4", box: "size-[84px]", pill: 58, lead: "text-[16px]", sub: "text-[14.5px]", body: "px-4 py-3.5", take: "text-[15.5px] leading-[1.5]", bottle: "mt-2 text-[13px]", example: "text-[12px]" },
  ba: { top: "gap-4 px-5 py-5", box: "size-[104px]", pill: 70, lead: "text-[19px]", sub: "text-[17px]", body: "px-5 py-4", take: "text-[19px] leading-[1.45]", bottle: "mt-2 text-[16px]", example: "text-[16px]" },
  mini: { top: "gap-3 px-3.5 py-3", box: "size-[62px]", pill: 46, lead: "text-[15.5px]", sub: "text-[13.5px]", body: "px-3.5 py-2.5", take: "text-[16px] leading-[1.4]", bottle: "mt-1.5 text-[12.5px] max-md:hidden", example: "text-[12px]" },
} as const;

/**
 * The card. `named` holds the three names in reading order: for, looks, name.
 * `take` can be a placeholder node (text the note didn't give).
 */
export function MedCard({
  named,
  pill,
  takeLabel,
  take,
  changeLabel,
  changed,
  sources,
  newBottle,
  illustration,
  lang,
  size = "family",
  footer,
}: {
  named: { for: ReactNode; looks: ReactNode; name: ReactNode };
  pill: { shape: "oval" | "round"; color: string };
  takeLabel: string;
  take: ReactNode;
  changeLabel?: string;
  changed?: boolean;
  sources?: number[];
  /** Left off the loved one's card: the picture note already says to check the bottle. */
  newBottle?: string;
  illustration: string;
  lang?: string;
  size?: keyof typeof SIZES;
  footer?: ReactNode;
}) {
  const s = SIZES[size];
  return (
    <article lang={lang} className="overflow-hidden rounded-[22px] border border-line bg-white">
      <div className={`flex items-center bg-tint ${s.top}`}>
        <div className={`flex shrink-0 flex-col items-center justify-center rounded-2xl bg-white ${s.box}`}>
          <Pill shape={pill.shape} color={pill.color} size={s.pill} />
        </div>
        <div className="min-w-0">
          {changeLabel ? (
            <span className={`mb-1.5 inline-block rounded-md px-2 py-0.5 text-[12px] font-medium ${changed ? "bg-spectrum text-white" : "bg-white text-smoky-rose"}`}>{changeLabel}</span>
          ) : null}
          <p className={`${s.lead} leading-snug font-semibold text-shadow-grey`}>{named.for}</p>
          <p className={`${s.sub} leading-snug text-body`}>{named.looks}</p>
          <p className={`${s.sub} leading-snug text-shadow-grey`}>{named.name}</p>
        </div>
      </div>
      <div className={s.body}>
        <p className={`${s.take} text-shadow-grey`}>
          <b className="font-semibold">{takeLabel}:</b> {take}
        </p>
        {newBottle ? <p className={`${s.bottle} leading-snug text-body`}>{newBottle}</p> : null}
        <p className={`${newBottle ? "mt-0.5" : "mt-2"} ${s.example} leading-snug text-smoky-rose italic`}>{illustration}</p>
        {sources ? <SourceLine lines={sources} className="mt-2" /> : null}
        {footer}
      </div>
    </article>
  );
}
