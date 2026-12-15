"use client";

import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { OUT, prefersReducedMotion } from "@/lib/motion";
import { useRef } from "react";
import { credibility as c } from "@/content/credibility";

// Credibility, after the cards. A quiet first pass (Ryan: look TBD). The supporters row is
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

export function Credibility() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      // Comes in each time the reader arrives from the cards above (the page has just faded back
      // to snow), and resets when they scroll back up past it.
      const els = gsap.utils.toArray<HTMLElement>("[data-reveal]", root.current);
      gsap.set(els, { autoAlpha: 0, y: 32 });
      ScrollTrigger.batch(els, {
        start: "top 90%",
        onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, ease: OUT, overwrite: true }),
        onLeaveBack: (b) => gsap.to(b, { autoAlpha: 0, y: 32, duration: 0.3, overwrite: true }),
      });
    },
    { scope: root },
  );

  const s = c.supporters;
  const r = c.research;
  return (
    <section ref={root} data-credibility="" aria-labelledby="research-title" className="relative z-10 px-8 py-28 xl:px-14">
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
        <div data-reveal="" className="mt-28 max-w-[720px]">
          <p className="font-mono text-[14px] text-clay">{r.eyebrow}</p>
          <h2 id="research-title" className="mt-3 font-display text-[48px] leading-[1.05] tracking-[-0.04em] text-balance text-shadow-grey">
            {r.title}
          </h2>
        </div>
        <ul className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {r.items.map((it) => (
            <li key={it.source} data-reveal="" data-research="" className="flex flex-col rounded-[24px] bg-tint p-7">
              <p className="font-display text-[40px] leading-none tracking-[-0.04em] text-shadow-grey">{it.stat}</p>
              <p className="mt-3 text-[16px] leading-[1.5] text-shadow-grey">{it.finding}</p>
              <p className="mt-3 text-[15px] leading-[1.5] text-body">{it.applies}</p>
              <a
                href={it.href}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-auto inline-flex min-h-12 items-center gap-2 pt-4 font-mono text-[13px] text-clay underline decoration-clay/30 underline-offset-4 hover:decoration-clay focus-visible:shadow-[0_0_0_3px_#F6EEEA,0_0_0_6px_#4F4FFF] focus-visible:outline-none"
              >
                {it.source}
                <span className="sr-only">{c.research.newTab}</span>
                <svg aria-hidden="true" width="11" height="11" viewBox="0 0 11 11">
                  <path d="M3 1.5h6.5V8M9.5 1.5L1.5 9.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
