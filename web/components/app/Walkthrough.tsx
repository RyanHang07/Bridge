"use client";

// Plays the demo end to end by tapping the app's own buttons, with a touch dot that shows where.
// A person can take over at any moment: any real tap or key press inside a screen pauses it.
// It only starts when asked, never taps the 911 card, and with reduced motion the dot stays away.

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { beats, chapters, walkthrough as copy } from "@/content/walkthrough";
import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";
import { Button } from "./ui";
import type { Demo } from "./useDemo";

/** Which beat the demo is on, and a key that changes whenever the screen does. */
function where(demo: Demo, tricky: boolean) {
  if (demo.share === "shared") return { beat: `ba${demo.ba}`, key: `ba${demo.ba}` };
  if (demo.share === "undo") return { beat: "undo", key: "undo" };
  if (demo.step === "progress") return { beat: demo.needsWord ? "needsYou" : "progress", key: `progress${demo.replay}${demo.needsWord}` };
  return { beat: demo.step === "verify" && !tricky ? "verifyClear" : demo.step, key: demo.step };
}

const audioPlaying = () => [...document.querySelectorAll("audio")].some((a) => !a.paused && !a.ended);

/** `tricky`: this language has a term to pick plainer words for. */
export function useWalkthrough(demo: Demo, tricky: boolean, stage: RefObject<HTMLElement | null>, dot: RefObject<HTMLElement | null>, showSide: (side: "you" | "loved-one") => void) {
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState({ key: "", n: 0 });
  const { beat, key } = where(demo, tricky);
  const side = demo.share === "shared" ? "loved-one" : "you";
  const n = at.key === key ? at.n : 0;
  const { taps, chapter } = beats[beat];
  const tap = taps[n];
  const done = beat === "ba3";

  const show = useRef(showSide);
  useEffect(() => {
    show.current = showSide;
  });

  /** Bring the button into view inside its screen, move the dot there, press it. */
  const press = useCallback(
    async (name: string, alive: () => boolean) => {
      const el = stage.current?.querySelector<HTMLButtonElement>(`[data-side] [data-tap="${name}"]:not(:disabled)`);
      const reduce = prefersReducedMotion();
      if (!el) {
        const part = stage.current?.querySelector<HTMLElement>(`[data-show="${name}"]`);
        const area = part?.closest<HTMLElement>("[data-screen]");
        if (part && area) await gsap.to(area, { scrollTop: area.scrollTop + part.getBoundingClientRect().top - area.getBoundingClientRect().top - 24, duration: reduce ? 0 : 0.8, ease: "power2.inOut" });
        return;
      }
      const box = el.closest<HTMLElement>("[data-screen]");
      if (box) {
        const b = box.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        const off = r.top < b.top + 60 ? r.top - b.top - 90 : r.bottom > b.bottom - 90 ? r.bottom - b.bottom + 130 : 0;
        if (off) await gsap.to(box, { scrollTop: box.scrollTop + off, duration: reduce ? 0 : 0.6, ease: "power2.inOut" });
      }
      if (!alive()) return;
      if (dot.current && !reduce) {
        const r = el.getBoundingClientRect();
        const to = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        if (gsap.getProperty(dot.current, "opacity") === 0) gsap.set(dot.current, { x: to.x + 70, y: to.y + 90 });
        await gsap.to(dot.current, { ...to, opacity: 1, duration: 0.7, ease: "power3.inOut" });
        if (!alive()) return;
        await gsap.to(dot.current, { scale: 0.72, duration: 0.12, ease: "power2.out" });
        gsap.to(dot.current, { scale: 1, duration: 0.3, ease: "power2.out" });
        gsap.to(dot.current, { opacity: 0, duration: 0.3, delay: 0.35 });
      }
      if (alive()) el.click();
    },
    [stage, dot],
  );

  // Follow the story to the side it's on.
  useEffect(() => {
    if (playing) show.current(side);
  }, [playing, side]);

  useEffect(() => {
    if (!playing || !tap) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const mover = dot.current;
    const go = async () => {
      // Let a voice clip finish before moving on.
      if (audioPlaying()) {
        timer = setTimeout(go, 300);
        return;
      }
      await press(tap.tap, () => live);
      if (live) setAt({ key, n: n + 1 });
    };
    timer = setTimeout(go, tap.hold);
    return () => {
      live = false;
      clearTimeout(timer);
      if (mover) gsap.to(mover, { opacity: 0, duration: 0.2, overwrite: true });
    };
  }, [playing, tap, key, n, press, dot]);

  // The trip is over: nothing left to play.
  const running = playing && !done;

  const next = async () => {
    setPlaying(false);
    if (demo.share === "undo") {
      demo.shareNow();
      show.current("loved-one");
      return;
    }
    show.current(side);
    if (!tap) return;
    // Give a side switch one frame to render.
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    await press(tap.tap, () => true);
    setAt({ key, n: n + 1 });
  };

  return {
    running,
    done,
    chapter,
    started: key !== "scope",
    waiting: beat === "undo",
    say: tap?.say ?? (taps.at(-1)?.say || beats[beat].say),
    play: () => {
      show.current(side);
      setPlaying(true);
    },
    pause: () => setPlaying(false),
    next,
    again: () => {
      setPlaying(false);
      setAt({ key: "", n: 0 });
      demo.reset();
      show.current("you");
    },
  };
}

export function WalkthroughBar({ w }: { w: ReturnType<typeof useWalkthrough> }) {
  const c = chapters[w.chapter];
  return (
    <section aria-label={copy.label} className="z-10 flex-none border-line bg-snow max-md:order-last max-md:border-t md:border-b">
      <div className="mx-auto flex items-center gap-x-8 gap-y-2 px-5 py-3 max-md:h-[136px] max-md:flex-col max-md:items-stretch max-md:justify-between md:h-[88px] md:px-8">
        <div className="min-w-0 flex-1">
          <ol className="flex items-center gap-x-4 max-xl:hidden">
            {chapters.map((x, i) => (
              <li
                key={x.title}
                aria-current={i === w.chapter ? "step" : undefined}
                className={`flex items-center gap-1.5 text-[13px] whitespace-nowrap ${i === w.chapter ? "font-semibold text-shadow-grey" : "text-smoky-rose"}`}
              >
                <span
                  aria-hidden="true"
                  className={`flex size-5 items-center justify-center rounded-full text-[11px] font-semibold ${
                    i < w.chapter || w.done ? "bg-clay text-white" : i === w.chapter ? "bg-shadow-grey text-white" : "border border-smoky-rose/50"
                  }`}
                >
                  {i + 1}
                </span>
                {x.title}
              </li>
            ))}
          </ol>
          <p className="text-[13px] text-smoky-rose xl:hidden">
            {w.chapter + 1} of {chapters.length} · {c.who === "you" ? copy.you : copy.lovedOne} · {c.title}
          </p>
          <p role="status" className="mt-1 text-[16px] leading-snug text-shadow-grey max-md:text-[15px]">
            {w.say}
          </p>
        </div>
        <div className="flex flex-none items-center gap-2">
          {w.done ? (
            <Button onClick={w.again} className="max-md:flex-1">{copy.again}</Button>
          ) : (
            <>
              <Button onClick={w.running ? w.pause : w.play} className="max-md:flex-1">
                <svg width="12" height="14" viewBox="0 0 14 16" aria-hidden="true">
                  {w.running ? <path d="M2 1.5h3.5v13H2zM8.5 1.5H12v13H8.5z" fill="currentColor" /> : <path d="M1 1.5l12 6.5-12 6.5z" fill="currentColor" />}
                </svg>
                {w.running ? copy.pause : w.started ? copy.resume : copy.watch}
              </Button>
              <Button variant="secondary" onClick={w.next}>
                {w.waiting ? copy.skipWait : copy.next}
              </Button>
              {w.started ? (
                <Button variant="quiet" onClick={w.again} className="max-md:hidden">
                  {copy.again}
                </Button>
              ) : null}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
