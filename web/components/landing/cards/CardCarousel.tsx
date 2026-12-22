"use client";

import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { OUT, prefersReducedMotion } from "@/lib/motion";
import { type KeyboardEvent, useRef, useState } from "react";
import { type CardId, cards, cardsSection } from "@/content/cards";
import { HANDOFF, handoffPx } from "@/components/landing/hero/handoff";
import { CardDither } from "@/components/landing/cards/CardDither";
import { MINI } from "@/components/landing/cards/MiniWindows";
import { COLOR, LILAC_WASH } from "@/lib/colors";
import { isPhone } from "@/lib/viewport";
import { behindLoader, loaderStore, scroller } from "@/components/landing/loaderStore";

// "A closer look", after How it works. A row of small cards along the top
// picks what shows in the content panel, which comes up from the bottom of the screen like an
// arch. The cards are tabs: click, or arrow keys, to switch. Cards not picked sit under the hero's
// clay dither, and the picked card's design clears (CardDither). A new pick's page comes up from
// below the screen and covers the previous one, like a card shuffled to the top of a deck: it
// grows a touch as it rises, and the page underneath sinks back a touch and dims.
//
// Arrival (components/landing/hero/handoff.ts): the section is pulled up under the hero, so its clay
// stage is already pinned while the hero's last window expands over the snow. The cards slide in
// from the left as one evenly spaced train, done as the clay finishes opening, then the panel rises
// from the bottom with the first card's content.
// Leaving mirrors the phone hand-off: after a short rest, the stage stays held
// while the panel's content animates away, the snow panel expands to cover the whole page, and
// the cards slide off to the right. The credibility section below then arrives on Snow.
// Phones: the row swipes sideways, and the picked card's text and picture stack in the panel. They
// are taller than the panel, so the page's own scroll moves them up through it before the exit (no
// scroll area inside the page to get stuck in).
// Reduced motion: no pull-up, no arrival and no fade; the row and the panel are simply there.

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
  const start = useRef(0); // the page scroll where the cards come to rest

  const pick = (id: CardId) => {
    if (id === selRef.current) return;
    setPrev(selRef.current);
    selRef.current = id;
    setSel(id);
    // Phones: a new card starts at its top, so the page glides back to where the cards rest.
    if (isPhone() && !prefersReducedMotion() && start.current && window.scrollY > start.current) {
      scroller.lenis?.scrollTo(start.current, { duration: 0.6 });
    }
  };

  // Arrival, scrubbed over the hand-off, plus the nav anchors.
  useGSAP(
    (_ctx, contextSafe) => {
      const section = root.current!;
      const q = gsap.utils.selector(section);
      const stage = q("[data-cards-stage]")[0] as HTMLElement;
      const reduced = prefersReducedMotion();
      const heroStage = document.querySelector<HTMLElement>("[data-stage]");

      let overlap = 0;
      let rest = 0; // scroll at rest on the cards, before the fade
      let exit = 0; // scroll over which the page fades back to Snow
      let read = 0; // phones: the part of the rest that moves the content up through the panel
      const tall = new Map<string, number>();
      const measure = () => {
        if (reduced || !heroStage) return;
        overlap = handoffPx();
        rest = window.innerHeight * 0.5;
        read = 0;
        if (isPhone()) {
          // How far each card's content runs past the panel.
          tall.clear();
          (q("[data-tabpanel]") as HTMLElement[]).forEach((p) => {
            tall.set(p.dataset.tabpanel!, Math.max(0, (p.querySelector("[data-panel-body]") as HTMLElement).offsetHeight - p.clientHeight));
          });
          read = Math.max(...tall.values());
          rest = read + window.innerHeight * 0.3;
        }
        exit = window.innerHeight * 1.1;
        section.style.marginTop = `${-(heroStage.offsetHeight + overlap)}px`;
        section.style.height = `${stage.offsetHeight + overlap + rest + exit}px`;
        // Once the snow has covered the page, the stage is one blank Snow screen: let the next
        // section ride up over most of it, so credibility comes in right after the exit.
        section.style.marginBottom = `${-Math.round(stage.offsetHeight * 0.88)}px`;
        q("[data-anchor]").forEach((el) => ((el as HTMLElement).style.top = `${overlap}px`));
      };
      let drawExit = () => {};
      const setup = () => {
        measure();
        ScrollTrigger.addEventListener("refreshInit", measure);

        if (!reduced && heroStage) {
          const entry = gsap.timeline({
            scrollTrigger: { trigger: section, start: "top top", end: () => `+=${overlap}`, scrub: 0.7, invalidateOnRefresh: true },
          });
          // One tween per element, not a stagger: a scrubbed stagger only sets its first target
          // before it starts.
          // The cards come in as a train: one line at their natural, even spacing, sliding in from
          // off the left edge together and easing to a stop in their places just as the clay finishes
          // opening (the end of HANDOFF.hole).
          const items = q("[data-card-item]") as HTMLElement[];
          const last = items[items.length - 1];
          const [c0, cd] = HANDOFF.cards;
          const off = () => -(last.offsetLeft + last.offsetWidth + 48);
          items.forEach((el) => {
            entry.fromTo(el, { x: off, autoAlpha: 1 }, { x: 0, duration: cd, ease: "power2.out" }, c0);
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
          // Phones: the page's scroll moves the picked card's content through the panel.
          const follow = (self: ScrollTrigger) => {
            start.current = self.start;
            const bodies = q("[data-panel-body]") as HTMLElement[];
            const y = self.scroll() - self.start;
            bodies.forEach((b) => {
              const max = tall.get((b.parentElement as HTMLElement).dataset.tabpanel!) ?? 0;
              b.style.transform = read ? `translateY(${-gsap.utils.clamp(0, max, y)}px)` : "";
            });
          };
          ScrollTrigger.create({ trigger: section, start: () => top() + overlap, end: () => top() + overlap + rest, onUpdate: follow, onRefresh: follow, onLeave: follow, onLeaveBack: follow });
          const exitTl = gsap.timeline({
            scrollTrigger: { trigger: section, start: () => top() + overlap + rest, end: () => top() + overlap + rest + exit, scrub: 0.7, invalidateOnRefresh: true },
            defaults: { immediateRender: false },
          });
          // 1. Every page's content (only the shown one is seen) drops and fades, top first, over
          // a good stretch of scroll so it reads as a motion, not a blink.
          // One value drives them all: a tween per piece (about 40) is slow to set up while the page loads.
          const parts = (q("[data-tabpanel]") as HTMLElement[]).map((p) => [...p.querySelectorAll("[data-rise-line], [data-rise]")]);
          const EXIT = 0.3 + 0.16;
          const leaving = { t: 0 };
          let drawnAt = 0;
          drawExit = () => {
            if (leaving.t === drawnAt) return;
            drawnAt = leaving.t;
            parts.forEach((els) =>
              els.forEach((el, i) => {
                const k = gsap.utils.clamp(0, 1, (leaving.t - (i * 0.16) / Math.max(1, els.length - 1)) / 0.3) ** 2;
                gsap.set(el, { y: 56 * k, autoAlpha: 1 - k });
              }),
            );
          };
          exitTl.fromTo(leaving, { t: 0 }, { t: EXIT, duration: EXIT, ease: "none", onUpdate: drawExit }, 0);
          // A refresh can move the timeline without calling onUpdate.
          ScrollTrigger.addEventListener("refresh", drawExit);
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
            // Where the row swipes it may be scrolled, so there every card travels the row's full length.
            const away = () => {
              const end = last.offsetLeft + last.offsetWidth;
              return end > window.innerWidth ? end + 40 : window.innerWidth - el.offsetLeft + 40;
            };
            exitTl.fromTo(el, { x: 0 }, { x: away, duration: 0.6, ease: "power2.in" }, 0);
          });
          if (exitTl.duration() < 1) exitTl.to({}, { duration: 1 - exitTl.duration() });
        }

      };
      // A link straight to a card (/#safety): the browser may have jumped before the anchors were in
      // place, so land on it once they are, and pick the card. A reload keeps the reader's own spot.
      const land = () => {
        const hit = ANCHORS.find((a) => `#${a.id}` === window.location.hash);
        const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
        if (!hit || nav?.type !== "navigate") return;
        document.getElementById(hit.id)?.scrollIntoView({ behavior: "instant" });
        pick(hit.card);
      };
      const fresh = loaderStore.get() === "loading";
      const ready = behindLoader(
        contextSafe!(() => {
          setup();
          if (fresh) land();
        }),
      );

      // The nav's "For older adults", "Safety" and "Case study" pick their card.
      const onClick = (e: MouseEvent) => {
        const href = (e.target as Element).closest?.("a[href^='#']")?.getAttribute("href");
        const hit = ANCHORS.find((a) => `#${a.id}` === href);
        if (hit) pick(hit.card);
      };
      document.addEventListener("click", onClick);
      return () => {
        ready.cancel();
        document.removeEventListener("click", onClick);
        ScrollTrigger.removeEventListener("refreshInit", measure);
        ScrollTrigger.removeEventListener("refresh", drawExit);
      };
    },
    { scope: root },
  );

  // Where the row swipes (phones and tablets), the picked card comes fully into view.
  useGSAP(
    () => {
      const row = root.current!.querySelector<HTMLElement>("[data-cards-row]")!;
      const item = row.querySelector<HTMLElement>(`[data-card-item="${sel}"]`)!;
      if (row.scrollWidth <= row.clientWidth) return;
      row.scrollTo({ left: item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    },
    { dependencies: [sel], scope: root },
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
        if (el.dataset.off === "true") {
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
      <div data-cards-stage="" className="top-0 flex h-[100svh] min-h-[700px] flex-col overflow-hidden pt-[104px] max-md:h-[100lvh] max-md:min-h-0 max-md:pt-[76px] motion-safe:sticky motion-reduce:h-auto motion-reduce:max-md:h-auto">
        <h2 id="cards-title" className="sr-only">
          {cardsSection.title}
        </h2>

        {/* The row: small cards, for picking */}
        <div data-cards-row="" role="tablist" aria-labelledby="cards-title" onKeyDown={onKey} className="relative z-10 flex gap-3 px-8 max-lg:overflow-x-auto max-lg:overscroll-x-contain max-lg:py-2 max-lg:[scrollbar-width:none] max-md:gap-2.5 max-md:px-4 motion-reduce:lg:flex-wrap xl:px-14">
          {cards.map((c, i) => {
            const look = LOOK[c.id];
            const on = sel === c.id;
            return (
              <div key={c.id} data-card-item={c.id} style={{ zIndex: cards.length - i }} className="relative min-w-[150px] flex-1 will-change-transform max-md:min-w-[138px] motion-reduce:flex-none">
                <button
                  type="button"
                  role="tab"
                  id={`card-tab-${c.id}`}
                  data-card={c.id}
                  aria-selected={on}
                  aria-controls={`card-panel-${c.id}`}
                  tabIndex={on ? 0 : -1}
                  onClick={() => pick(c.id)}
                  style={{ background: look.bg }}
                  className={`relative flex h-[148px] w-full flex-col max-md:h-[108px] max-md:rounded-[18px] max-md:p-3.5 overflow-hidden rounded-[22px] p-4 text-left transition-[transform,box-shadow,opacity] duration-200 ${
                    on ? "-translate-y-1 shadow-[0_0_0_3px_var(--color-snow)]" : "opacity-85 hover:-translate-y-1 hover:opacity-100"
                  } ${look.dark ? "text-snow" : "text-shadow-grey"} ${ring}`}
                >
                  {/* A quarter curve from the mark, as the card's suit */}
                  <svg aria-hidden="true" viewBox="0 0 120 120" className="absolute -top-4 -right-4 size-20 opacity-[0.12]">
                    <path d="M0 120 A120 120 0 0 1 120 0 L120 120 Z" fill="currentColor" />
                  </svg>
                  {/* The veil covers the card's design; the number and title stay on top, readable. */}
                  <CardDither clear={on} />
                  <span className="relative mt-auto font-display text-[18px] max-md:text-[16px] leading-[1.12] tracking-[-0.02em] text-balance">{c.title}</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* The content: comes up from the bottom, like an arch */}
        <div data-panel-wrap="" className="relative mx-4 mt-6 min-h-0 flex-1 will-change-transform max-md:mx-2 max-md:mt-2 motion-reduce:min-h-[600px] motion-reduce:max-md:min-h-0 motion-reduce:max-md:flex-none xl:mx-8">
          {/* Panels not picked keep their layout (invisible, not removed): GSAP measures them at start-up,
              and it has to lift an element with no layout out of the page to do that, which is slow. */}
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
                data-off={sel !== c.id && prev !== c.id}
                style={{ zIndex: sel === c.id ? 2 : 1 }}
                className="data-[off=true]:invisible motion-reduce:data-[off=true]:hidden! absolute inset-0 grid origin-top motion-reduce:max-md:relative grid-cols-[1fr_minmax(300px,400px)] gap-12 rounded-t-[44px] bg-snow shadow-[0_-18px_40px_-24px_rgba(41,37,38,0.45)] px-10 pt-10 focus-visible:outline-none md:max-lg:grid-cols-[1fr_290px] md:max-lg:gap-8 md:max-lg:px-8 max-md:block max-md:overflow-clip max-md:rounded-t-[32px] max-md:px-0 max-md:pt-0 xl:px-14"
              >
                <div data-panel-body="" className="md:contents max-md:px-5 max-md:pt-7 max-md:pb-[calc(32px+100lvh-100svh)]">
                <div className="min-h-0 md:overflow-y-auto md:pb-10">
                  <h3 className="font-display text-[40px] max-md:text-[30px] leading-[1.08] tracking-[-0.03em] text-shadow-grey">
                    <span className="block overflow-hidden pb-1">
                      <span data-rise-line="" className="block">
                        {c.title}
                      </span>
                    </span>
                  </h3>
                  <p data-rise="" className="mt-3 max-w-[560px] text-[19px] max-md:text-[18px] leading-[1.45] text-shadow-grey">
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
                <div data-rise="" className="h-[440px] max-h-full min-h-0 max-md:mt-7 max-md:h-auto max-md:max-h-none">
                  <Mini />
                </div>
                </div>
                <div data-page-dim="" aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-t-[44px] bg-clay opacity-0 max-md:rounded-t-[32px]" />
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
