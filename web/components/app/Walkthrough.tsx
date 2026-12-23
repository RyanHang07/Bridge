"use client";

// Plays the demo end to end by tapping the app's own buttons, with a touch dot that shows where.
// A person can take over at any moment: any real tap or key press inside a screen pauses it.
// It only starts when asked, never taps the 911 card, and with reduced motion the dot stays away.

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { beats, chapters, walkthrough as copy } from "@/content/walkthrough";
import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";
import { Button } from "./ui";
import { BA_SCREENS, type Demo, type DemoState } from "./useDemo";

/** Which beat the demo is on, and a key that changes whenever the screen does. */
function where(demo: Demo, tricky: boolean) {
  if (demo.share === "shared") {
    // Their screens by name, so a card a caregiver adds (amlodipine) doesn't shift the others.
    const screen = demo.screens[Math.min(demo.ba, demo.screens.length - 1)];
    const beat = screen === "amlodipine" ? "baAmlo" : `ba${BA_SCREENS.indexOf(screen)}`;
    return { beat, key: `${beat}-${demo.ba}` };
  }
  if (demo.share === "undo") return { beat: "undo", key: "undo" };
  if (demo.step === "pair") return demo.theirDone ? { beat: "pair", key: "pair" } : { beat: "setup", key: "setup" };
  if (demo.step === "progress") return { beat: demo.needsWord ? "needsYou" : "progress", key: `progress${demo.replay}${demo.needsWord}` };
  return { beat: demo.step === "verify" && !tricky ? "verifyClear" : demo.step, key: demo.step };
}

const audioPlaying = () => [...document.querySelectorAll("audio")].some((a) => !a.paused && !a.ended);

/** `tricky`: this language has a term to pick plainer words for. */
export function useWalkthrough(demo: Demo, tricky: boolean, stage: RefObject<HTMLElement | null>, dot: RefObject<HTMLElement | null>, showSide: (side: "you" | "loved-one") => void) {
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState({ key: "", n: 0 });
  // Playback speed: waits and the dot's moves both scale with it.
  const [rate, setRate] = useState(1);
  const speed = useRef(rate);
  useEffect(() => {
    speed.current = rate;
  }, [rate]);
  // One tap at a time: Next and Back are ignored while a tap is still moving, so fast clicks can't
  // stack moves on a button that's already gone.
  const busy = useRef(false);
  const { beat, key } = where(demo, tricky);
  const side = demo.share === "shared" || beat === "setup" ? "loved-one" : "you";
  const n = at.key === key ? at.n : 0;
  const { taps, chapter } = beats[beat];
  const tap = taps[n];
  const done = beat === "ba5";

  // Where each screen began, in order, so Back can return to it. A screen's own taps (a tab, a source)
  // are undone by going back to its start; at a screen's start, Back goes to the one before.
  const history = useRef<{ key: string; state: DemoState }[]>([]);
  useEffect(() => {
    const h = history.current;
    if (h.at(-1)?.key !== key) h.push({ key, state: demo.state });
  }, [key, demo.state]);

  const show = useRef(showSide);
  useEffect(() => {
    show.current = showSide;
  });

  /** Bring the button into view inside its screen, move the dot there, press it. */
  const press = useCallback(
    async (name: string, alive: () => boolean) => {
      const el = stage.current?.querySelector<HTMLButtonElement>(`[data-side] [data-tap="${name}"]:not(:disabled)`);
      const reduce = prefersReducedMotion();
      const k = 1 / speed.current;
      if (dot.current) gsap.killTweensOf(dot.current);
      if (!el) {
        const part = stage.current?.querySelector<HTMLElement>(`[data-show="${name}"]`);
        const area = part?.closest<HTMLElement>("[data-scroll], [data-screen]");
        if (part && area) await gsap.to(area, { scrollTop: area.scrollTop + part.getBoundingClientRect().top - area.getBoundingClientRect().top - 24, duration: reduce ? 0 : 0.8 * k, ease: "power2.inOut" });
        return;
      }
      const box = el.closest<HTMLElement>("[data-scroll], [data-screen]");
      if (box) {
        const b = box.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        const off = r.top < b.top + 60 ? r.top - b.top - 90 : r.bottom > b.bottom - 90 ? r.bottom - b.bottom + 130 : 0;
        if (off) await gsap.to(box, { scrollTop: box.scrollTop + off, duration: reduce ? 0 : 0.6 * k, ease: "power2.inOut" });
      }
      if (!alive() || !el.isConnected) return;
      const r = el.getBoundingClientRect();
      // A button that left the screen has no place: never send the dot to the corner for it.
      const placed = r.width > 0 && r.height > 0;
      if (dot.current && !reduce && placed) {
        const to = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        if (gsap.getProperty(dot.current, "opacity") === 0) gsap.set(dot.current, { x: to.x + 70, y: to.y + 90 });
        await gsap.to(dot.current, { ...to, opacity: 1, duration: 0.7 * k, ease: "power3.inOut" });
        if (!alive() || !el.isConnected) return;
        await gsap.to(dot.current, { scale: 0.72, duration: 0.12 * k, ease: "power2.out" });
        gsap.to(dot.current, { scale: 1, duration: 0.3 * k, ease: "power2.out" });
        gsap.to(dot.current, { opacity: 0, duration: 0.3 * k, delay: 0.35 * k });
      } else if (dot.current) gsap.set(dot.current, { opacity: 0 });
      if (alive() && el.isConnected && !el.disabled) el.click();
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
    timer = setTimeout(go, tap.hold / speed.current);
    return () => {
      live = false;
      clearTimeout(timer);
      if (mover) gsap.to(mover, { opacity: 0, duration: 0.2, overwrite: true });
    };
  }, [playing, tap, key, n, press, dot]);

  // The trip is over: nothing left to play.
  const running = playing && !done;

  const next = async () => {
    if (busy.current) return;
    setPlaying(false);
    if (demo.share === "undo") {
      demo.shareNow();
      show.current("loved-one");
      return;
    }
    show.current(side);
    if (!tap) return;
    // Give a side switch one frame to render.
    busy.current = true;
    try {
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      await press(tap.tap, () => true);
      setAt({ key, n: n + 1 });
    } finally {
      busy.current = false;
    }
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
    canBack: key !== "scope" || n > 0,
    rate,
    faster: () => setRate((r) => (copy.speeds as readonly number[])[((copy.speeds as readonly number[]).indexOf(r) + 1) % copy.speeds.length]),
    back: () => {
      if (busy.current) return;
      setPlaying(false);
      if (dot.current) gsap.set(dot.current, { opacity: 0 });
      const h = history.current;
      if (n === 0 && h.length > 1) h.pop();
      const to = h.at(-1);
      if (!to) return;
      demo.restore(to.state);
      setAt({ key: to.key, n: 0 });
      const s = to.state;
      show.current(s.share === "shared" || (s.step === "pair" && !s.theirDone) ? "loved-one" : "you");
    },
    again: () => {
      setPlaying(false);
      setAt({ key: "", n: 0 });
      history.current = [];
      demo.reset();
      show.current("you");
    },
  };
}

function Arrow({ back }: { back?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className={back ? "rotate-180" : ""}>
      <path d="M3.5 9h11M10 4.5L14.5 9 10 13.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function WalkthroughBar({ w }: { w: ReturnType<typeof useWalkthrough> }) {
  const c = chapters[w.chapter];
  return (
    <section aria-label={copy.label} className="z-10 flex-none border-line bg-snow max-md:order-last max-md:border-t md:border-b">
      <div className="mx-auto flex items-center gap-x-8 gap-y-2 px-5 py-3 max-md:h-[136px] max-md:flex-col max-md:items-stretch max-md:justify-between md:h-[88px] md:px-8 short:h-16 short:py-1">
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
          <p className="text-[13px] text-smoky-rose short:hidden xl:hidden">
            {w.chapter + 1} of {chapters.length} · {c.who === "you" ? copy.you : copy.lovedOne} · {c.title}
          </p>
          <p role="status" className="mt-1 text-[16px] leading-snug text-shadow-grey max-md:text-[15px]">
            {w.say}
          </p>
        </div>
        {/* Start over on the left, then back, play or pause, and forward: one tap at a time. */}
        <div className="flex flex-none items-center gap-2">
          {w.started ? (
            <Button variant="quiet" onClick={w.again}>
              {copy.again}
            </Button>
          ) : null}
          <Button variant="secondary" aria-label={copy.back} title={copy.back} onClick={w.back} disabled={!w.canBack} className="w-12 !px-0 disabled:opacity-40">
            <Arrow back />
          </Button>
          {w.done ? null : (
            <>
              <Button onClick={w.running ? w.pause : w.play} className="max-md:flex-1">
                <svg width="12" height="14" viewBox="0 0 14 16" aria-hidden="true">
                  {w.running ? <path d="M2 1.5h3.5v13H2zM8.5 1.5H12v13H8.5z" fill="currentColor" /> : <path d="M1 1.5l12 6.5-12 6.5z" fill="currentColor" />}
                </svg>
                {w.running ? copy.pause : w.started ? copy.resume : copy.watch}
              </Button>
              <Button variant="quiet" aria-label={copy.speed(w.rate)} title={copy.speed(w.rate)} onClick={w.faster} className="w-14 !px-0 tabular-nums">
                {w.rate}x
              </Button>
              {w.waiting ? (
                <Button variant="secondary" onClick={w.next}>
                  {copy.skipWait}
                </Button>
              ) : (
                <Button variant="secondary" aria-label={copy.next} title={copy.next} onClick={w.next} className="w-12 !px-0">
                  <Arrow />
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
