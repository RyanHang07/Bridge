"use client";

import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { OUT, prefersReducedMotion } from "@/lib/motion";
import { type KeyboardEvent, useRef, useState } from "react";
import { type CardId, cards, cardsSection } from "@/content/cards";
import { HANDOFF, handoffPx } from "@/components/landing/hero/handoff";
import { CardDither } from "@/components/landing/cards/CardDither";
import { MINI } from "@/components/landing/cards/MiniWindows";
import { COLOR, LILAC_WASH } from "@/lib/colors";

// "A closer look", after How it works (Ryan's sketch, Dec 14). A row of small cards along the top
// picks what shows in the content panel, which comes up from the bottom of the screen like an
// arch. The cards are tabs: click, or arrow keys, to switch. Cards not picked sit under the hero's
// clay dither, and the picked card's design clears (CardDither). A new pick's page comes up from
// below the screen and covers the previous one, like a card shuffled to the top of a deck: it
// grows a touch as it rises, and the page underneath sinks back a touch and dims.
//
// Arrival (components/landing/hero/handoff.ts): the section is pulled up under the hero, so its clay
// stage is already pinned while the hero's last window expands over the snow. The cards land as
// a stacked deck in the first card's place and shuffle out into their line, then the panel rises
// from the bottom with the first card's content.
// Leaving mirrors the phone hand-off (Ryan, Dec 14): after a short rest, the stage stays held
// while the panel's content animates away, the snow panel expands to cover the whole page, and
// the cards slide off to the right. The credibility section below then arrives on Snow.
// Reduced motion: no pull-up, no arrival and no fade; the row and the panel are simply there.

const CARD_H = 148; // the cards share the row's width, as in the sketch

/** Nav anchors that select a card. They all sit where the section comes to rest. */
const ANCHORS: { id: string; card: CardId }[] = [
  { id: "for-older-adults", card: "older-adults" },
  { id: "safety", card: "safety" },
  { id: "case-study", card: "case-study" },
];

const LOOK: Record<CardId, { bg: string; dark?: boolean }> = {
  readers: { bg: "linear-gradient(160deg, #F7E9E2, #EBD3C8)" },
  "older-adults": { bg: "#F3E6DF" },
  languages: { bg: LILAC_WASH("70% 70% at 80% 25%", "70% 70% at 25% 85%") },
  safety: { bg: COLOR.shadowGrey, dark: true },
  urgent: { bg: COLOR.snow },
  "case-study": { bg: COLOR.cardDark, dark: true }, // the row sits on clay, so not clay
};

const ring = "focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_var(--color-clay),0_0_0_6px_var(--color-spectrum)]";

export function CardCarousel() {
  const root = useRef<HTMLElement>(null);
  const [sel, setSel] = useState<CardId>(cards[0].id);
  // The page being overtaken: it stays up under the new window until that has expanded.
  const [prev, setPrev] = useState<CardId | null>(null);
  const selRef = useRef<CardId>(cards[0].id);
  const firstRender = useRef(true);

  const pick = (id: CardId) => {
    if (id === selRef.current) return;
    setPrev(selRef.current);
    selRef.current = id;
    setSel(id);
  };

  // Arrival, scrubbed over the hand-off, plus the nav anchors.
  useGSAP(
    () => {
      const section = root.current!;
      const q = gsap.utils.selector(section);
      const stage = q("[data-cards-stage]")[0] as HTMLElement;
      const reduced = prefersReducedMotion();
      const heroStage = document.querySelector<HTMLElement>("[data-stage]");

      let overlap = 0;
      let rest = 0; // scroll at rest on the cards, before the fade
      let exit = 0; // scroll over which the page fades back to Snow
      const measure = () => {
        if (reduced || !heroStage) return;
        overlap = handoffPx();
        rest = window.innerHeight * 0.5;
        exit = window.innerHeight * 1.1;
        section.style.marginTop = `${-(heroStage.offsetHeight + overlap)}px`;
        section.style.height = `${stage.offsetHeight + overlap + rest + exit}px`;
        // Once the snow has covered the page, the stage is one blank Snow screen: let the next
        // section ride up over most of it, so credibility comes in right after the exit.
        section.style.marginBottom = `${-Math.round(stage.offsetHeight * 0.7)}px`;
        q("[data-anchor]").forEach((el) => ((el as HTMLElement).style.top = `${overlap}px`));
      };
      measure();
      ScrollTrigger.addEventListener("refreshInit", measure);

      if (!reduced && heroStage) {
        const entry = gsap.timeline({
          scrollTrigger: { trigger: section, start: "top top", end: () => `+=${overlap}`, scrub: 0.7, invalidateOnRefresh: true },
        });
        // One tween per element, not a stagger: a scrubbed stagger only sets its first target
        // before it starts.
        // The deck lands in the first card's place (first card on top), then the cards shuffle
        // out into their line, nearest first.
        const items = q("[data-card-item]") as HTMLElement[];
        const home = items[0];
        const [c0, cd] = HANDOFF.cards;
        const each = (cd * 0.3) / Math.max(1, items.length - 1);
        const TILT = [0, -3, 2.5, -2, 3, -1.5];
        items.forEach((el, i) => {
          const dx = () => home.offsetLeft - el.offsetLeft;
          const tilt = TILT[i % TILT.length];
          entry
            .fromTo(el, { x: dx, y: 22, rotation: tilt, autoAlpha: 0 }, { x: dx, y: 0, rotation: tilt, autoAlpha: 1, duration: cd * 0.2, ease: "power2.out" }, c0)
            .fromTo(el, { x: dx, rotation: tilt }, { x: 0, rotation: 0, duration: cd * 0.45, ease: "power3.inOut", immediateRender: false }, c0 + cd * 0.25 + i * each);
        });
        const [p0, pd] = HANDOFF.panel;
        entry.fromTo(q("[data-panel-wrap]"), { yPercent: 100 }, { yPercent: 0, duration: pd, ease: "power3.out" }, p0);
        const first = q(`[data-tabpanel="${cards[0].id}"]`)[0] as HTMLElement;
        const [r0, rd] = HANDOFF.rise;
        entry.fromTo(first.querySelectorAll("[data-rise-line]"), { yPercent: 110 }, { yPercent: 0, duration: rd * 0.5, ease: "power3.out" }, r0);
        const blocks = first.querySelectorAll("[data-rise]");
        blocks.forEach((el, i) => {
          entry.fromTo(el, { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: rd * 0.5, ease: "power3.out" }, r0 + 0.08 + (i * rd * 0.5) / Math.max(1, blocks.length - 1));
        });
        if (entry.duration() < HANDOFF.length) entry.to({}, { duration: HANDOFF.length - entry.duration() });

        // Leaving: the content animates away, the snow panel expands over the page, the cards
        // slide off to the right. (immediateRender off: these must not touch anything until the
        // reader gets here.)
        const top = () => section.getBoundingClientRect().top + window.scrollY;
        const exitTl = gsap.timeline({
          scrollTrigger: { trigger: section, start: () => top() + overlap + rest, end: () => top() + overlap + rest + exit, scrub: 0.7, invalidateOnRefresh: true },
          defaults: { immediateRender: false },
        });
        // 1. Every page's content (only the shown one is seen) drops and fades, top first, over
        // a good stretch of scroll so it reads as a motion, not a blink.
        q("[data-tabpanel]").forEach((panel) => {
          const parts = panel.querySelectorAll("[data-rise-line], [data-rise]");
          parts.forEach((el, i) => {
            exitTl.fromTo(el, { y: 0, autoAlpha: 1 }, { y: 56, autoAlpha: 0, duration: 0.3, ease: "power1.in" }, (i * 0.16) / Math.max(1, parts.length - 1));
          });
        });
        // 2. The snow panel expands to cover the page: a full-stage snow layer, clipped to the
        // panel's own shape, opens out to every edge.
        const cover = q("[data-snow-cover]")[0] as HTMLElement;
        const wrap = q("[data-panel-wrap]")[0] as HTMLElement;
        const panelClip = () => {
          const s = stage.getBoundingClientRect();
          const w = wrap.getBoundingClientRect();
          // The wrap's layout box (its entry transform is done by now).
          const t = wrap.offsetTop;
          return `inset(${t}px ${s.width - (w.right - s.left)}px 0px ${w.left - s.left}px round 44px 44px 0px 0px)`;
        };
        exitTl
          .set(cover, { autoAlpha: 1 }, 0.42)
          .fromTo(cover, { clipPath: panelClip }, { clipPath: "inset(0px 0px 0px 0px round 0px 0px 0px 0px)", duration: 0.45, ease: "power2.inOut" }, 0.42);
        // 3. The cards slide off to the right together, starting with the content (no stagger).
        items.forEach((el) => {
          exitTl.fromTo(el, { x: 0 }, { x: () => window.innerWidth - el.offsetLeft + 40, duration: 0.6, ease: "power2.in" }, 0);
        });
        if (exitTl.duration() < 1) exitTl.to({}, { duration: 1 - exitTl.duration() });
      }

      // The nav's "For older adults", "Safety" and "Case study" pick their card.
      const onClick = (e: MouseEvent) => {
        const href = (e.target as Element).closest?.("a[href^='#']")?.getAttribute("href");
        const hit = ANCHORS.find((a) => `#${a.id}` === href);
        if (hit) pick(hit.card);
      };
      document.addEventListener("click", onClick);
      return () => {
        document.removeEventListener("click", onClick);
        ScrollTrigger.removeEventListener("refreshInit", measure);
      };
    },
    { scope: root },
  );

  // Switching cards: the new page comes up from below the screen over the old one, like a card
  // shuffled to the top, then its content rises in.
  useGSAP(
    () => {
      if (firstRender.current) {
        firstRender.current = false;
        return;
      }
      if (prefersReducedMotion()) {
        setPrev(null);
        return;
      }
      const panels = gsap.utils.toArray<HTMLElement>("[data-tabpanel]", root.current);
      const p = panels.find((el) => el.dataset.tabpanel === sel)!;
      // The page underneath sinks back a touch and dims under clay; a page still rising from a
      // quick earlier pick just stops where it is and becomes the one underneath.
      panels.forEach((el) => {
        const dim = el.querySelector("[data-page-dim]");
        gsap.killTweensOf([el, dim]);
        if (el === p) {
          gsap.set(dim, { opacity: 0 });
          return;
        }
        if (el.hidden) {
          gsap.set(el, { clearProps: "transform" });
          return;
        }
        gsap.to(el, { scale: 0.985, duration: 0.7, ease: "power2.out" });
        gsap.to(dim, { opacity: 0.32, duration: 0.6, ease: "power1.out" });
      });
      gsap.fromTo(
        p,
        { yPercent: 102, scale: 0.97 },
        {
          yPercent: 0,
          scale: 1,
          duration: 0.85,
          ease: "power3.out",
          onComplete: () => {
            gsap.set(panels, { clearProps: "transform" });
            setPrev(null);
          },
        },
      );
      // No overwrite here: it would also kill the scroll exit's tweens on the same elements.
      gsap.fromTo(p.querySelectorAll("[data-rise-line]"), { yPercent: 110 }, { yPercent: 0, duration: 0.55, delay: 0.03, ease: OUT });
      gsap.fromTo(p.querySelectorAll("[data-rise]"), { y: 28, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, delay: 0.07, stagger: 0.04, ease: OUT });
    },
    { dependencies: [sel], scope: root },
  );

  // Tabs keyboard pattern: arrows, Home and End move and select.
  const onKey = (e: KeyboardEvent) => {
    const i = cards.findIndex((c) => c.id === sel);
    const next = ({ ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: cards.length - 1 } as Record<string, number>)[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const id = cards[(next + cards.length) % cards.length].id;
    pick(id);
    root.current!.querySelector<HTMLElement>(`[data-card="${id}"]`)!.focus();
  };

  return (
    <section ref={root} data-cards="" aria-labelledby="cards-title" className="relative z-0 bg-clay">
      {ANCHORS.map((a) => (
        <span key={a.id} id={a.id} data-anchor={a.id} aria-hidden="true" className="absolute left-0 top-0" />
      ))}
      <div data-cards-stage="" className="top-0 flex h-[100svh] min-h-[700px] flex-col overflow-hidden pt-[104px] motion-safe:sticky motion-reduce:h-auto">
        <h2 id="cards-title" className="sr-only">
          {cardsSection.title}
        </h2>

        {/* The row: small cards, for picking */}
        <div data-cards-row="" role="tablist" aria-labelledby="cards-title" onKeyDown={onKey} className="relative z-10 flex gap-3 px-8 motion-reduce:flex-wrap xl:px-14">
          {cards.map((c, i) => {
            const look = LOOK[c.id];
            const on = sel === c.id;
            return (
              <div key={c.id} data-card-item={c.id} style={{ zIndex: cards.length - i }} className="relative min-w-[150px] flex-1 will-change-transform motion-reduce:flex-none">
                <button
                  type="button"
                  role="tab"
                  id={`card-tab-${c.id}`}
                  data-card={c.id}
                  aria-selected={on}
                  aria-controls={`card-panel-${c.id}`}
                  tabIndex={on ? 0 : -1}
                  onClick={() => pick(c.id)}
                  style={{ height: CARD_H, background: look.bg }}
                  className={`relative flex w-full flex-col overflow-hidden rounded-[22px] p-4 text-left transition-[transform,box-shadow,opacity] duration-200 ${
                    on ? "-translate-y-1 shadow-[0_0_0_3px_var(--color-snow)]" : "opacity-85 hover:-translate-y-1 hover:opacity-100"
                  } ${look.dark ? "text-snow" : "text-shadow-grey"} ${ring}`}
                >
                  {/* A quarter curve from the mark, as the card's suit */}
                  <svg aria-hidden="true" viewBox="0 0 120 120" className="absolute -top-4 -right-4 size-20 opacity-[0.12]">
                    <path d="M0 120 A120 120 0 0 1 120 0 L120 120 Z" fill="currentColor" />
                  </svg>
                  {/* The veil covers the card's design; the number and title stay on top, readable. */}
                  <CardDither clear={on} />
                  <span className="relative mt-auto font-display text-[18px] leading-[1.12] tracking-[-0.02em] text-balance">{c.title}</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* The content: comes up from the bottom, like an arch */}
        <div data-panel-wrap="" className="relative mx-4 mt-6 min-h-0 flex-1 will-change-transform motion-reduce:min-h-[600px] xl:mx-8">
          {cards.map((c) => {
            const Mini = MINI[c.id];
            return (
              <div
                key={c.id}
                id={`card-panel-${c.id}`}
                data-tabpanel={c.id}
                role="tabpanel"
                aria-labelledby={`card-tab-${c.id}`}
                tabIndex={0}
                hidden={sel !== c.id && prev !== c.id}
                style={{ zIndex: sel === c.id ? 2 : 1 }}
                className="absolute inset-0 grid origin-top grid-cols-[1fr_minmax(300px,400px)] gap-12 rounded-t-[44px] bg-snow shadow-[0_-18px_40px_-24px_rgba(41,37,38,0.45)] px-10 pt-10 focus-visible:outline-none xl:px-14"
              >
                <div className="min-h-0 overflow-y-auto pb-10">
                  <h3 className="font-display text-[40px] leading-[1.08] tracking-[-0.03em] text-shadow-grey">
                    <span className="block overflow-hidden pb-1">
                      <span data-rise-line="" className="block">
                        {c.title}
                      </span>
                    </span>
                  </h3>
                  <p data-rise="" className="mt-3 max-w-[560px] text-[19px] leading-[1.45] text-shadow-grey">
                    {c.hook}
                  </p>
                  {c.body.map((b) => (
                    <p key={b} data-rise="" className="mt-4 max-w-[560px] text-[16px] leading-[1.55] text-body">
                      {b}
                    </p>
                  ))}
                  {c.points && (
                    <ul className="mt-5 flex max-w-[560px] flex-col gap-2.5 text-[16px] leading-[1.5] text-body">
                      {c.points.map((p) => (
                        <li key={p} data-rise="" className="flex gap-2.5">
                          <span aria-hidden="true" className="mt-[9px] size-1.5 shrink-0 rounded-full bg-clay" />
                          {p}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div data-rise="" className="h-[440px] max-h-full min-h-0">
                  <Mini />
                </div>
                <div data-page-dim="" aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-t-[44px] bg-clay opacity-0" />
              </div>
            );
          })}
        </div>

        {/* The leaving snow: starts as the panel's own shape, opens to cover the page */}
        <div data-snow-cover="" aria-hidden="true" className="pointer-events-none absolute inset-0 bg-snow" style={{ visibility: "hidden" }} />
      </div>
    </section>
  );
}
