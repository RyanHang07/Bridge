"use client";

import { gsap, useGSAP } from "@/lib/gsap";
import { OUT, prefersReducedMotion } from "@/lib/motion";
import { useRef } from "react";
import { credibility as c } from "@/content/credibility";

// Credibility, after the cards. The supporters row is
// fictional and says so right under it. The research cards are real and link to their sources.

/** Simple drawn marks for the fictional supporters. Deliberately generic: none copies a real brand. */
function OrgMark({ kind }: { kind: string }) {
  const common = { width: 30, height: 30, viewBox: "0 0 30 30", "aria-hidden": true, fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (kind) {
    case "wing":
      return (
        <svg {...common}>
          <path d="M3 20c6 0 10-3 12-9 2 6 6 9 12 9" />
          <path d="M9 20c2 3 4 5 6 5s4-2 6-5" />
        </svg>
      );
    case "wave":
      return (
        <svg {...common}>
          <path d="M3 11c3-3 5-3 8 0s5 3 8 0 5-3 8 0" />
          <path d="M3 19c3-3 5-3 8 0s5 3 8 0 5-3 8 0" />
        </svg>
      );
    case "sun":
      return (
        <svg {...common}>
          <circle cx="15" cy="17" r="6" />
          <path d="M15 4v3M5.5 8.5l2 2M24.5 8.5l-2 2M3 17h3M24 17h3" />
        </svg>
      );
    case "grid":
      return (
        <svg {...common} fill="currentColor" stroke="none">
          {[0, 1, 2].flatMap((r) => [0, 1, 2].map((k) => <circle key={`${r}${k}`} cx={7 + k * 8} cy={7 + r * 8} r={2.4} />))}
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M6 24C6 13 13 6 24 6c0 11-7 18-18 18z" />
          <path d="M6 24L17 13" />
        </svg>
      );
  }
}

type Chart = (typeof c.research.items)[number]["chart"];
const MAIN = "bg-clay";
const SOFT = "bg-[#B98A82]";
const OTHER = "bg-[#C9BEBA]";
const TRACK = "bg-[#EADFDB]";
const pctOf = (v: number, max: number) => `${(v / max) * 100}%`;

/** A small chart per finding: one hue (clay) for what Bridge acts on, grey for the comparison.
 *  Plain HTML bars, so the labels stay text; every mark has a hover title, and the card's own
 *  three lines say the same numbers for screen readers (the chart is aria-hidden). */
function ResearchChart({ chart }: { chart: Chart }) {
  const label = "font-mono text-[12px] leading-none text-body";
  if (chart.kind === "range") {
    return (
      <div aria-hidden="true">
        <div className="flex justify-between">
          <span className={label}>{chart.label}</span>
          <span className={`${label} text-shadow-grey`}>
            {chart.from} to {chart.to}
            {chart.unit}
          </span>
        </div>
        <div className={`relative mt-3 h-3 rounded-full ${TRACK}`}>
          <div
            title={`${chart.from} to ${chart.to}${chart.unit}`}
            className={`absolute inset-y-0 rounded-full ${MAIN}`}
            style={{ left: pctOf(chart.from, chart.max), width: pctOf(chart.to - chart.from, chart.max) }}
          />
        </div>
        <div className="relative mt-2 h-3">
          {chart.ticks.map((t) => (
            <span key={t} className={`${label} absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full`} style={{ left: pctOf(t, chart.max) }}>
              {t}
            </span>
          ))}
        </div>
      </div>
    );
  }
  if (chart.kind === "ranges" || chart.kind === "bars") {
    return (
      <div aria-hidden="true" className="space-y-3">
        {chart.rows.map((r) => {
          const from = "from" in r ? r.from : 0;
          const to = "to" in r ? r.to : r.value;
          const text = "from" in r ? `${r.from} to ${r.to}${chart.unit}` : `${r.value}${chart.unit}`;
          return (
            <div key={r.label}>
              <div className="flex justify-between gap-3">
                <span className={label}>{r.label}</span>
                <span className={`${label} ${r.main ? "text-shadow-grey" : ""}`}>{text}</span>
              </div>
              <div className={`relative mt-2 h-3 rounded-full ${TRACK}`}>
                <div
                  title={`${r.label}: ${text}`}
                  className={`absolute inset-y-0 rounded-full ${r.main ? MAIN : OTHER}`}
                  style={{ left: pctOf(from, chart.max), width: pctOf(to - from, chart.max) }}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  }
  if (chart.kind === "count") {
    return (
      <div aria-hidden="true">
        <span className={label}>{chart.label}</span>
        <div className="mt-3 flex gap-2">
          {Array.from({ length: chart.n }, (_, i) => (
            <span key={i} title={`Point ${i + 1} of ${chart.n}`} className={`grid h-8 w-8 place-items-center rounded-full ${MAIN} font-mono text-[12px] text-snow`}>
              {i + 1}
            </span>
          ))}
        </div>
      </div>
    );
  }
  // split: one bar of 100%, segments with a 2px gap, labelled underneath
  return (
    <div aria-hidden="true">
      <div className="flex h-3 gap-[2px]">
        {chart.parts.map((p, i) => (
          <div
            key={p.label}
            title={`${p.label}: ${p.value}%`}
            className={`h-full ${p.main ? ("light" in p ? SOFT : MAIN) : TRACK} ${i === 0 ? "rounded-l-full" : ""} ${i === chart.parts.length - 1 ? "rounded-r-full" : ""}`}
            style={{ width: `${p.value}%` }}
          />
        ))}
      </div>
      <ul className="mt-3 space-y-1.5">
        {chart.parts.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${p.main ? ("light" in p ? SOFT : MAIN) : TRACK}`} />
            <span className={label}>{p.label}</span>
            <span className={`${label} ml-auto ${p.main ? "text-shadow-grey" : ""}`}>{p.value}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Credibility() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      // Comes in each time the reader arrives from the cards above (the page has just faded back
      // to snow), and resets when they scroll back up past it.
      const els = gsap.utils.toArray<HTMLElement>("[data-reveal]", root.current);
      gsap.set(els, { autoAlpha: 0, y: 32 });
      // The browser watches for them (no scroll positions to measure while the page loads).
      const io = new IntersectionObserver(
        (entries) => {
          const inView = entries.filter((e) => e.isIntersecting).map((e) => e.target);
          const below = entries.filter((e) => !e.isIntersecting && e.boundingClientRect.top > 0).map((e) => e.target);
          if (inView.length) gsap.to(inView, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, ease: OUT, overwrite: true });
          if (below.length) gsap.to(below, { autoAlpha: 0, y: 32, duration: 0.3, overwrite: true });
        },
        { rootMargin: "0px 0px -10% 0px" },
      );
      els.forEach((el) => io.observe(el));
      return () => io.disconnect();
    },
    { scope: root },
  );

  const s = c.supporters;
  const r = c.research;
  return (
    <section ref={root} data-credibility="" aria-labelledby="research-title" className="relative z-10 px-8 pt-20 pb-28 max-md:px-5 max-md:pt-14 max-md:pb-16 xl:px-14">
      <div className="mx-auto max-w-[1240px]">
        {/* Fictional supporters, labelled as such */}
        <div data-reveal="" data-supporters="">
          <h2 className="text-center font-mono text-[13px] tracking-[0.04em] text-smoky-rose">{s.label}</h2>
          <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-14 gap-y-8 text-shadow-grey/70">
            {s.orgs.map((o) => (
              <li key={o.name} className="flex items-center gap-3">
                <OrgMark kind={o.mark} />
                <span className="sr-only">{o.name}</span>
                <span aria-hidden="true" className="flex flex-col leading-none">
                  <span className={`text-[19px] font-semibold ${o.short === o.short.toUpperCase() ? "tracking-[0.12em]" : "tracking-[-0.01em]"}`}>{o.short}</span>
                  <span className="mt-1 text-[11px] tracking-[0.03em]">{o.sub}</span>
                </span>
              </li>
            ))}
          </ul>
          <p data-disclaimer="" className="mt-8 text-center text-[13px] text-smoky-rose">
            {s.disclaimer}
          </p>
        </div>

        {/* Real research */}
        <div data-reveal="" className="mt-28 max-w-[720px] max-md:mt-20">
          <p className="font-mono text-[14px] text-clay">{r.eyebrow}</p>
          <h2 id="research-title" className="mt-3 font-display text-[48px] max-md:text-[36px] leading-[1.05] tracking-[-0.04em] text-balance text-shadow-grey">
            {r.title}
          </h2>
        </div>
        <ul className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {r.items.map((it) => (
            <li key={it.source} data-reveal="" data-research="" className="flex flex-col rounded-[24px] bg-tint p-7 max-md:p-6">
              {/* Skim order: the rule, the number, its chart, one sentence, the source. */}
              <h3 className="font-display text-[22px] leading-[1.2] tracking-[-0.02em] text-balance text-shadow-grey">{it.rule}</h3>
              <p className="mt-5 text-[16px] leading-[1.45] text-body">
                <span className="mr-1.5 font-display text-[32px] leading-none tracking-[-0.04em] text-clay">{it.stat}</span>
                {it.finding}
              </p>
              <div className="mt-5 mb-2">
                <ResearchChart chart={it.chart} />
              </div>
              <a
                href={it.href}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-auto inline-flex min-h-12 items-center gap-2 pt-4 font-mono text-[13px] text-clay underline decoration-clay/30 underline-offset-4 hover:decoration-clay focus-visible:shadow-[0_0_0_3px_#F6EEEA,0_0_0_6px_#4F4FFF] focus-visible:outline-none"
              >
                [{it.ref}] {it.source}
                <span className="sr-only">{c.research.newTab}</span>
                <svg aria-hidden="true" width="11" height="11" viewBox="0 0 11 11">
                  <path d="M3 1.5h6.5V8M9.5 1.5L1.5 9.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              </a>
            </li>
          ))}
        </ul>
        <a
          href={r.allRefs.href}
          data-reveal=""
          className="mt-8 inline-flex min-h-12 items-center gap-2 font-mono text-[14px] text-clay underline decoration-clay/30 underline-offset-4 hover:decoration-clay focus-visible:shadow-[0_0_0_3px_#FFFCFA,0_0_0_6px_#4F4FFF] focus-visible:outline-none"
        >
          {r.allRefs.label} →
        </a>
      </div>
    </section>
  );
}
