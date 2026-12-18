"use client";

import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { OUT, SWAP, prefersReducedMotion } from "@/lib/motion";
import { useRef, useState } from "react";
import { hero, phone } from "@/content/hero";
import { heroCta, homeScreen, motionToggle } from "@/content/landing";
import { Dither, dither } from "@/components/ui/Dither";
import { HowText, PhoneLayers, WindowRail, addHowItWorks, hiwLength, phoneScale } from "@/components/landing/hero/HowItWorks";
import { UploadPhoto, UploadRow } from "@/components/app-screens/Upload";
import { Bird } from "@/components/landing/hero/Bird";
import { HANDOFF, VH_PER_SECOND } from "@/components/landing/hero/handoff";
import { loaderStore } from "@/components/landing/loaderStore";
import { MarkSvg } from "@/components/ui/Mark";
import { MARK_BOX, PERCH, SCENE, VINES } from "@/components/landing/hero/vines";

// Scene-only colours (never in the app UI). Olive family, matched to clay's saturation and
// lightness; Ryan's green pick is still open, so these are the olive candidate.
const C = {
  stem: "#5C6838",
  leaf: "#6E7B44",
  leafLight: "#8E9B5E",
  petal: "#F0C9BE",
  petalShade: "#E2AE9F",
  centre: "#D4A04A",
};

const LEAF_D = "M0 0 C4.5 -5 12.5 -5.6 18.5 0 C12.5 5.6 4.5 5 0 0 Z";
const ICON = 54; // app icon, px
const MARK_IN_ICON = 0.74; // mark width inside the icon

/** Who sits where, which way they face, and where they fly in from (relative to the perch). */
// Uneven timing: Mom first, Kevin and Dad close together, Bà last and slowest, from the other side.
// "at" is the arrival start in seconds; "from" is where each flies in from, relative to its perch.
const BIRDS = [
  { name: "mom", ...PERCH.mom, flip: false, from: [-560, -150], dur: 1.3, at: 1.0 },
  { name: "kevin", ...PERCH.kevin, flip: false, from: [-380, -170], dur: 1.15, at: 1.75 },
  { name: "dad", ...PERCH.dad, flip: false, from: [-560, -250], dur: 1.45, at: 2.05 },
  { name: "ba", ...PERCH.ba, flip: true, from: [-280, -190], dur: 1.9, at: 2.8 }, // flipped: from the right
] as const;

// Fade the scene's own art at its edges, so birds and vines come and go softly.
const EDGE_MASK = {
  maskImage:
    "linear-gradient(to right, transparent 0, #000 13%, #000 87%, transparent 100%), linear-gradient(to bottom, transparent 0, #000 16%, #000 88%, transparent 100%)",
  maskComposite: "intersect",
  WebkitMaskImage:
    "linear-gradient(to right, transparent 0, #000 13%, #000 87%, transparent 100%), linear-gradient(to bottom, transparent 0, #000 16%, #000 88%, transparent 100%)",
  WebkitMaskComposite: "source-in",
} as const;

const pct = (n: number, of: number) => `${(n / of) * 100}%`;

// Scroll length: How it works starts at HIW_AT on the hero timeline, then the hand-off into the
// cards (./handoff.ts). About 30vh of scroll per timeline second, so the mark reaches the phone in
// about one screen of scrolling.
const HIW_AT = 6.5;
const HANDOFF_AT = HIW_AT + hiwLength;
const TOTAL = HANDOFF_AT + HANDOFF.length;

export function HeroScene() {
  const root = useRef<HTMLElement>(null);
  const idle = useRef<gsap.core.Animation[]>([]);
  const [motion, setMotion] = useState<"off" | "on" | "paused">("off");

  useGSAP(
    (_ctx, contextSafe) => {
      const q = gsap.utils.selector(root);
      const one = <T extends Element = HTMLElement>(sel: string) => q(sel)[0] as unknown as T;
      const reduced = prefersReducedMotion();

      const markWrap = one("[data-mark-wrap]");
      const sceneBox = one("[data-scene-box]");
      const phoneWrap = one("[data-phone-wrap]");
      const phoneEl = one("[data-phone]");
      const phoneBox = one("[data-phone-box]");
      const k = () => phoneScale(phoneBox);
      const screen = one("[data-phone-screen]");
      const slot = one("[data-icon-slot]");
      const stage = one("[data-stage]");
      const snow = one("[data-snow]");

      // ---- Measurements (layout only, so they hold at any scroll position) ----
      // The mark's resting box comes from the scene box (which GSAP never moves).
      const markRest = () => {
        const b = sceneBox.getBoundingClientRect();
        return {
          cx: b.left + b.width * ((MARK_BOX.x + MARK_BOX.w / 2) / SCENE.w),
          cy: b.top + b.height * ((MARK_BOX.y + MARK_BOX.h / 2) / SCENE.h),
          w: b.width * (MARK_BOX.w / SCENE.w),
        };
      };
      // The icon slot where the phone will stop: its offset inside the phone is unaffected by
      // the phone's own y transform, so add it to the (never moved) wrapper.
      const slotFinal = () => {
        const s = slot.getBoundingClientRect();
        const p = phoneEl.getBoundingClientRect();
        const w = phoneWrap.getBoundingClientRect();
        return { cx: s.left - p.left + w.left + s.width / 2, cy: s.top - p.top + w.top + s.height / 2 };
      };
      const slotInset = () => {
        const s = slot.getBoundingClientRect();
        const r = screen.getBoundingClientRect();
        const px = (n: number) => `${n / k()}px`; // clip-path works in the phone's own px
        return `inset(${px(s.top - r.top)} ${px(r.right - s.right)} ${px(r.bottom - s.bottom)} ${px(s.left - r.left)} round 14px)`;
      };

      // ---- First frame (before the loader lifts) ----
      const stems = q("[data-stem]");
      const leaves = q("[data-leaf]");
      const flowers = q("[data-flower]");
      gsap.set(q("[data-app]"), { autoAlpha: 0 });
      gsap.set(q("[data-icon-bg], [data-icon-label], [data-app-content]"), { autoAlpha: 0 });
      gsap.set(q("[data-window], [data-hiw]"), { autoAlpha: 0 });
      gsap.set(leaves, { transformOrigin: "0% 50%" });
      gsap.set(flowers, { transformOrigin: "50% 50%" });
      q("[data-wing]").forEach((w) => gsap.set(w, { transformOrigin: "100% 45%" }));
      q("[data-wing-far]").forEach((w) => gsap.set(w, { transformOrigin: "100% 85%" }));
      q("[data-bird-face]").forEach((f) => gsap.set(f, { transformOrigin: "24.5px 100%" }));

      // ---- Arrival: vines grow on, then the family flies in (plays once, by time) ----
      const arrival = gsap.timeline({ paused: true, defaults: { ease: OUT } });
      if (!reduced) {
        gsap.set(stems, { drawSVG: "0%" });
        gsap.set(leaves, { scale: 0 });
        gsap.set(flowers, { scale: 0, rotation: -50 });

        const grow: Record<string, [number, number]> = {
          // [start, duration] in seconds
          main: [0, 2.2],
          "runner-left": [0.25, 1.5],
          "runner-right": [1.85, 1.3],
        };
        VINES.forEach((v) => {
          // Hanging strands start when the main vine reaches them, and take longer the longer they are.
          const [t0, dur] =
            v.anchor !== undefined ? [grow.main[0] + v.anchor * grow.main[1], 0.35 + v.len / 150] : grow[v.id];
          const vine = one(`[data-vine="${v.id}"]`);
          arrival.to(vine.querySelector("[data-stem]"), { drawSVG: "100%", duration: dur, ease: "power1.inOut" }, t0);
          vine.querySelectorAll<SVGElement>("[data-leaf]").forEach((leaf) => {
            const at = Number(leaf.dataset.at);
            arrival.to(leaf, { scale: 1, duration: 0.55 }, t0 + at * dur * 0.97);
          });
          vine.querySelectorAll<SVGElement>("[data-flower]").forEach((fl) => {
            const at = Number(fl.dataset.at);
            arrival.to(fl, { scale: 1, rotation: 0, duration: 0.7 }, t0 + at * dur + 0.15);
          });
        });

        // Birds: Mom, Dad, Kevin, then Bà, slower. Each glides in with flapping wings, then folds them.
        BIRDS.forEach((b) => {
          const arrive = one(`[data-bird-arrive="${b.name}"]`);
          const wing = one(`[data-wing="${b.name}"]`);
          const far = one(`[data-wing-far="${b.name}"]`);
          const legs = one(`[data-legs="${b.name}"]`);
          const t0 = b.at;
          const [fx, fy] = b.from;
          gsap.set(arrive, { x: fx, y: fy, rotation: -6 });
          gsap.set(legs, { autoAlpha: 0 });
          gsap.set(far, { autoAlpha: 1 });
          arrival
            .to(
              arrive,
              {
                motionPath: {
                  path: [
                    { x: fx * 0.55, y: fy * 1.15 },
                    { x: fx * 0.15, y: fy * 0.45 },
                    { x: 0, y: 0 },
                  ],
                  curviness: 1.2,
                },
                rotation: 0,
                duration: b.dur,
                ease: "power2.out",
              },
              t0,
            )
            .to(
              wing,
              { keyframes: { rotation: [0, 72, -28, 72, -28, 64, -20, 40, 0] }, duration: b.dur, ease: "none" },
              t0,
            )
            .to(far, { keyframes: { rotation: [0, -40, 18, -40, 18, -30, 0] }, duration: b.dur * 0.9, ease: "none" }, t0)
            .to(far, { autoAlpha: 0, duration: 0.2 }, t0 + b.dur - 0.25)
            .to(legs, { autoAlpha: 1, duration: 0.2 }, t0 + b.dur - 0.3)
            .fromTo(one(`[data-bird-body="${b.name}"]`), { y: 0 }, { y: 1.2, duration: 0.15, yoyo: true, repeat: 1, ease: "sine.inOut" }, t0 + b.dur - 0.05);
        });
      }

      // ---- Idle: slow and small; pauses when the scene clears or the reader pauses it ----
      const buildIdle = () => {
        const list: gsap.core.Animation[] = [];
        BIRDS.forEach((b, i) => {
          const tl = gsap.timeline({ repeat: -1, repeatDelay: 3.5 + i * 0.9, delay: 1 + i * 1.3 });
          const body = one(`[data-bird-body="${b.name}"]`);
          const face = one(`[data-bird-face="${b.name}"]`);
          const wing = one(`[data-wing="${b.name}"]`);
          // A hop that turns the bird around: up with a quick flap, flip at the top, land with a small settle.
          const hop = (to: 1 | -1) =>
            gsap
              .timeline()
              .to(body, { y: -6, duration: 0.17, ease: "power2.out" })
              .to(wing, { rotation: 38, duration: 0.12, yoyo: true, repeat: 1, ease: "sine.inOut" }, 0)
              .set(face, { scaleX: to }, 0.15)
              .to(body, { y: 0, duration: 0.19, ease: "power2.in" }, 0.17)
              .to(body, { y: 0.9, duration: 0.09, yoyo: true, repeat: 1, ease: "sine.out" });
          tl.to(one(`[data-head="${b.name}"]`), { rotation: i % 2 ? -9 : 8, transformOrigin: "25% 90%", duration: 0.35, ease: SWAP })
            .to(one(`[data-head="${b.name}"]`), { rotation: 0, duration: 0.45, ease: SWAP }, "+=1.4")
            .to(wing, { rotation: 10, duration: 0.18, yoyo: true, repeat: 1, ease: "sine.inOut" }, "+=0.8")
            .add(hop(-1), `+=${1.2 + i * 0.7}`)
            .to(wing, { rotation: 12, duration: 0.16, yoyo: true, repeat: 3, ease: "sine.inOut" }, `+=${2.2 + (i % 2) * 1.1}`)
            .add(hop(1), "+=1.6");
          list.push(tl);
        });
        q("[data-flower]").forEach((fl, i) => {
          list.push(
            gsap.to(fl, { rotation: i % 2 ? 7 : -7, duration: 2.6 + (i % 4) * 0.5, ease: "sine.inOut", yoyo: true, repeat: -1, delay: (i % 5) * 0.4 }),
          );
        });
        idle.current = list;
        return list;
      };

      let userPaused = false;
      let inView = true;
      const syncIdle = () => idle.current.forEach((a) => a.paused(userPaused || !inView || mode !== "perched"));

      // ---- Flight: the family leaves and comes back by time, not by scrub ----
      // Scrolling past the first beat starts the fly-away, which then plays on its own. Faster scrolling
      // (or a jump from the nav) speeds it up, so the birds are always gone before the phone arrives.
      // Back at the top, they fly home facing the way they travel, and land.
      let mode: "perched" | "leaving" | "away" | "returning" = "perched";
      let flight: gsap.core.Timeline | null = null;
      const pace = (v: number) => gsap.utils.clamp(1, 5, 1 + Math.abs(v) / 1400);
      const flapLoop = (wing: Element, far: Element, dur: number) => [
        gsap.to(wing, { keyframes: { rotation: [0, 70, -26, 70, -26, 70, -26, 70, -26, 70, -26, 60, 0] }, duration: dur, ease: "none", overwrite: "auto" }),
        gsap.to(far, { keyframes: { rotation: [0, -40, 18, -40, 18, -40, 18, -40, 18, -30, 0] }, duration: dur, ease: "none", overwrite: "auto" }),
      ];
      // Some birds are drawn mirrored (their perch group has a negative x scale), so a path written
      // in their own space would point the wrong way. dir() is +1 or -1 per bird to undo that, so
      // every bird flies out up and to the right of the screen, and faces where it travels.
      const dir = (name: string) => {
        const g = one(`[data-bird-scroll="${name}"]`)?.parentElement as unknown as SVGGraphicsElement | null;
        const m = g?.transform?.baseVal?.consolidate()?.matrix;
        return m && m.a < 0 ? -1 : 1;
      };
      const leave = (v: number) => {
        if (reduced) return;
        if (arrival.isActive()) arrival.progress(1);
        flight?.kill();
        mode = "leaving";
        syncIdle();
        flight = gsap.timeline({ onComplete: () => void (mode = "away") });
        BIRDS.forEach((b, i) => {
          const at = i * 0.12;
          const wing = one(`[data-wing="${b.name}"]`);
          const far = one(`[data-wing-far="${b.name}"]`);
          flight!
            .to(one(`[data-bird-body="${b.name}"]`), { y: 0, duration: 0.1 }, at)
            .to(one(`[data-bird-face="${b.name}"]`), { scaleX: dir(b.name), duration: 0.01 }, at) // turn to face the way out
            .to(one(`[data-legs="${b.name}"]`), { autoAlpha: 0, duration: 0.15 }, at + 0.08)
            .to(far, { autoAlpha: 1, duration: 0.1 }, at)
            .to(
              one(`[data-bird-scroll="${b.name}"]`),
              { x: dir(b.name) * (560 + i * 40), y: -380 - i * 30, rotation: -10 * dir(b.name), duration: 1.6, ease: "power1.in" },
              at,
            )
            .add(flapLoop(wing, far, 1.6), at);
        });
        flight.timeScale(pace(v));
      };
      const comeBack = (v: number) => {
        if (reduced) return;
        flight?.kill();
        mode = "returning";
        flight = gsap.timeline({
          onComplete: () => {
            mode = "perched";
            syncIdle();
          },
        });
        BIRDS.forEach((b, i) => {
          const at = (3 - i) * 0.15;
          const wing = one(`[data-wing="${b.name}"]`);
          const far = one(`[data-wing-far="${b.name}"]`);
          const body = one(`[data-bird-body="${b.name}"]`);
          flight!
            .set(one(`[data-bird-face="${b.name}"]`), { scaleX: -dir(b.name) }, 0) // facing home
            .set(far, { autoAlpha: 1 }, 0)
            .to(one(`[data-bird-scroll="${b.name}"]`), { x: 0, y: 0, rotation: 0, duration: 1.5, ease: "power2.out" }, at)
            .add(flapLoop(wing, far, 1.45), at)
            .to(far, { autoAlpha: 0, duration: 0.2 }, at + 1.3)
            .to(one(`[data-legs="${b.name}"]`), { autoAlpha: 1, duration: 0.2 }, at + 1.2)
            .fromTo(body, { y: 0 }, { y: 1.2, duration: 0.15, yoyo: true, repeat: 1, ease: "sine.inOut", immediateRender: false }, at + 1.45);
        });
        flight.timeScale(pace(v));
      };
      // Past this point (well before the phone arrives) the birds should be on their way out. While
      // scrolling they always fly (never vanish): a fly-away still under way here speeds up to at
      // least 3x, so it is over in about half a second.
      const GONE_BY = 0.9;
      function steer(t: number, v: number) {
        if (t > 0.12 && (mode === "perched" || mode === "returning")) leave(v);
        else if (t < 0.05 && (mode === "away" || mode === "leaving")) comeBack(v);
        else if (flight && (mode === "leaving" || mode === "returning")) flight.timeScale(Math.max(flight.timeScale(), pace(v)));
        if (t > GONE_BY && mode === "leaving") flight?.timeScale(Math.max(flight.timeScale(), 3));
      }
      // Some moves skip the in-between updates (a reload partway down, a jump from the nav), so the
      // birds also sync to wherever the page is. With no scroll to watch, a page already past
      // GONE_BY has them away at once (unseen), so none is left perched in the cleared scene.
      const syncFlight = (t: number) => {
        steer(t, 0);
        if (t > GONE_BY && mode === "leaving") flight?.progress(1);
      };

      // ---- Scroll beats 1 to 4, scrubbed (so scrolling up plays them backward) ----
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.7,
          invalidateOnRefresh: true,
          onUpdate: (self) => steer(self.progress * TOTAL, self.getVelocity()),
          onRefresh: (self) => syncFlight(self.progress * TOTAL),
        },
      });

      if (!reduced) {
        // 1. Clear: the family flies off, the vines fade down, the haze lifts, the copy lifts away.
        // (The birds are not scrubbed: see "Flight" below.)
        tl.to(q("[data-vines-scroll]"), { autoAlpha: 0, y: 16, duration: 1.7, ease: "power1.in" }, 0.5)
          .fromTo(dither, { p: 0 }, { p: 1, duration: 2.7, ease: "power1.in", onUpdate: () => dither.render(), immediateRender: false }, 0.1)
          .to(q("[data-copy]"), { autoAlpha: 0, y: -70, duration: 1.6, ease: "power1.in" }, 0.2)
          .to(q("[data-motion-toggle]"), { autoAlpha: 0, duration: 0.8 }, 0.3);

        // 2. Descend: the phone rises into place and the mark lands in its app icon slot.
        tl.fromTo(phoneEl, { y: () => (window.innerHeight * 0.95) / k() }, { y: 0, duration: 1.5, ease: "power3.out" }, 1.8)
          .to(markWrap, { scale: () => (ICON * k() * MARK_IN_ICON) / markRest().w, duration: 1.3, ease: "power2.inOut" }, 1.4)
          .to(
            markWrap,
            {
              x: () => slotFinal().cx - markRest().cx,
              y: () => slotFinal().cy - markRest().cy,
              duration: 1.7,
              ease: "power2.inOut",
            },
            1.6,
          )
          .to(q("[data-icon-bg], [data-icon-label]"), { autoAlpha: 1, duration: 0.4 }, 3.05);

        // 3. Open: the icon grows into the screen, like an app launch, and becomes the upload screen.
        tl.set(q("[data-app]"), { autoAlpha: 1 }, 3.55)
          .fromTo(q("[data-app]"), { clipPath: () => slotInset() }, { clipPath: "inset(0px 0px 0px 0px round 34px)", duration: 1.2, ease: "power2.inOut" }, 3.55)
          .to(markWrap, { autoAlpha: 0, duration: 0.5 }, 3.6)
          .fromTo(q("[data-app-content]"), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: OUT }, 4.3);

        // 4. Hand off: the first window rises behind the phone and How it works begins.
        tl.fromTo(q("[data-window]"), { autoAlpha: 0, y: () => window.innerHeight * 0.35 }, { autoAlpha: 1, y: 0, duration: 1.4, ease: "power2.out" }, 4.4)
          .fromTo(q("[data-hiw]"), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1.0, ease: OUT }, 3.6); // as the phone opens, so the left side is never blank for long
      } else {
        // Reduced motion: no travel, just crossfades between still frames.
        gsap.set(phoneEl, { y: 0 });
        gsap.set(q("[data-app], [data-app-content]"), { autoAlpha: 1 });
        gsap.set(q("[data-app]"), { clipPath: "inset(0px 0px 0px 0px round 34px)" });
        gsap.set(phoneWrap, { autoAlpha: 0 });
        tl.to(q("[data-scene-box], [data-copy], [data-haze]"), { autoAlpha: 0, duration: 2 }, 0.5)
          .to(phoneWrap, { autoAlpha: 1, duration: 2 }, 3)
          .to(q("[data-window], [data-hiw]"), { autoAlpha: 1, duration: 1 }, 5);
      }

      // 5. How it works: the windows pass behind the still phone (its own file).
      const how = addHowItWorks(tl, q, HIW_AT, { stage, phoneWrap, phoneEl, reduced });
      ScrollTrigger.addEventListener("refreshInit", how.layout);
      ScrollTrigger.addEventListener("refresh", how.refresh);

      // 6. Hand off to the cards (./handoff.ts): the clay window behind Bà's screen expands into a
      // hole that opens the whole snow page, and the phone drops away with her screen still on it.
      // The card row is pinned underneath, so its cards show through the hole as they flow in.
      const lastWin = one('[data-win="4"]');
      const hole = { p: 0 };
      const drawHole = () => {
        const p = hole.p;
        // Fully open: hide the snow, or its clipped outer edge leaves a hairline across the clay.
        snow.style.visibility = p >= 1 ? "hidden" : "";
        if (p <= 0) {
          snow.style.clipPath = "";
          lastWin.style.visibility = "";
          root.current!.style.pointerEvents = "";
          return;
        }
        const W = stage.clientWidth;
        const H = stage.clientHeight;
        // From the last window (the hole takes its place, same clay underneath) to past every edge.
        const pad = 140;
        const sr = stage.getBoundingClientRect();
        const wr = lastWin.getBoundingClientRect();
        const from = [wr.left - sr.left, wr.top - sr.top, wr.right - sr.left, wr.bottom - sr.top];
        const to = [-pad, -pad, W + pad, H + pad];
        // The left and top edges lag, so the snow lingers in the top left, where the cards come in.
        const [l, t, r, b] = from.map((v, i) => v + (to[i] - v) * (i < 2 ? Math.pow(p, 1.35) : p));
        const rad = Math.min(44 + 216 * p, (r - l) / 2, (b - t) / 2);
        const f = (n: number) => n.toFixed(1);
        const ring =
          `M${f(l + rad)} ${f(t)}H${f(r - rad)}A${f(rad)} ${f(rad)} 0 0 1 ${f(r)} ${f(t + rad)}` +
          `V${f(b - rad)}A${f(rad)} ${f(rad)} 0 0 1 ${f(r - rad)} ${f(b)}` +
          `H${f(l + rad)}A${f(rad)} ${f(rad)} 0 0 1 ${f(l)} ${f(b - rad)}` +
          `V${f(t + rad)}A${f(rad)} ${f(rad)} 0 0 1 ${f(l + rad)} ${f(t)}Z`;
        snow.style.clipPath = `path(evenodd, "M0 0H${W}V${H}H0Z ${ring}")`;
        lastWin.style.visibility = "hidden";
        // Once the clay is most of the screen, clicks belong to the cards underneath.
        root.current!.style.pointerEvents = p > 0.6 ? "none" : "";
      };
      if (!reduced) {
        const at = (k: readonly [number, number]) => HANDOFF_AT + k[0];
        tl.fromTo(hole, { p: 0 }, { p: 1, duration: HANDOFF.hole[1], ease: "power2.inOut", onUpdate: drawHole, immediateRender: false }, at(HANDOFF.hole))
          .fromTo(phoneWrap, { y: 0 }, { y: () => (window.innerHeight * 1.1) / k(), duration: HANDOFF.drop[1], ease: "power2.in", immediateRender: false }, at(HANDOFF.drop));
      }
      if (tl.duration() < TOTAL) tl.to({}, { duration: TOTAL - tl.duration() });
      ScrollTrigger.addEventListener("refresh", drawHole);

      // Idle only runs while the scene is still there (top ~20% of the scroll) and the birds are perched.
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "18% top",
        onLeave: () => {
          inView = false;
          syncIdle();
        },
        onEnterBack: () => {
          inView = true;
          syncIdle();
        },
      });

      const startIdle = () => {
        if (reduced) return;
        buildIdle();
        syncIdle();
        setMotion("on");
      };

      const unsub = loaderStore.onDone((how) => {
        if (tl.scrollTrigger) syncFlight(tl.scrollTrigger.progress * TOTAL);
        if (how === "flew" && !reduced && mode === "perched") {
          arrival.eventCallback("onComplete", startIdle).play();
        } else {
          // Not at the hero (or reduced motion): land on the rest frame without the arrival.
          arrival.progress(1);
          startIdle();
        }
      });

      const toggle = contextSafe!((e: Event) => {
        userPaused = !userPaused;
        syncIdle();
        setMotion(userPaused ? "paused" : "on");
        (e.currentTarget as HTMLElement).blur?.();
      });
      const btn = one<HTMLButtonElement>("[data-motion-toggle]");
      btn.addEventListener("click", toggle);

      return () => {
        unsub();
        btn.removeEventListener("click", toggle);
        ScrollTrigger.removeEventListener("refreshInit", how.layout);
        ScrollTrigger.removeEventListener("refresh", how.refresh);
        ScrollTrigger.removeEventListener("refresh", drawHole);
      };
    },
    { scope: root },
  );

  return (
    <section ref={root} id="top" aria-labelledby="hero-title" className="relative z-10" style={{ height: `${100 + TOTAL * VH_PER_SECOND}vh` }}>
      {/* Anchor for "See how it works": the point where beat 4 has finished and step 1 shows. */}
      <span id="how-it-works" aria-hidden="true" className="absolute left-0" style={{ top: `calc((100% - 100vh) * ${(HIW_AT - 0.1) / TOTAL})` }} />

      <div data-stage="" className="sticky top-0 isolate h-[100svh] min-h-[700px] overflow-hidden max-md:h-[100lvh] max-md:min-h-0">
        {/* The snow page. Everything but the phone, so the hand-off's hole can open it around the phone. */}
        <div data-snow="" className="absolute inset-0 bg-snow">
        <div data-haze="" className="absolute inset-0">
          <Dither />
        </div>

        {/* Hero copy */}
        {/* Copy and mark share one centre line: the copy is centred in the stage, and the scene box is
            shifted so the mark's own centre (not the box's) sits at 50%. */}
        <div className="relative mx-auto flex h-full max-w-[1600px] items-center px-8 max-md:items-start max-md:px-6 max-md:pt-[96px] xl:px-14">
          <div data-copy="" className="relative z-30 max-w-[440px] xl:max-w-[480px] min-[1440px]:max-w-[540px]">
            <h1
              id="hero-title"
              className="font-display text-[48px] max-md:text-[clamp(32px,10.3vw,44px)] leading-[1.05] tracking-[-0.04em] text-balance text-shadow-grey xl:text-[56px] min-[1440px]:text-[64px]"
            >
              {hero.headline}
            </h1>
            <p className="mt-6 max-w-[520px] text-[18px] max-md:mt-5 max-md:text-[17px] md:max-lg:max-w-[310px] leading-[1.5] text-pretty text-body xl:text-[20px]">{hero.subline}</p>
            <a
              href={heroCta.href}
              className="mt-8 max-md:mt-7 inline-flex min-h-14 items-center rounded-full bg-clay px-8 text-[18px] font-medium text-snow transition-colors duration-150 hover:bg-clay-dark focus-visible:shadow-[0_0_0_4px_var(--color-snow),0_0_0_7px_var(--color-spectrum)] focus-visible:outline-none"
            >
              {heroCta.label}
            </a>
          </div>

          {/* How it works: the left column of steps */}
          <HowText />
        </div>

        {/* The windows of How it works; the first rises behind the phone in beat 4 */}
        <WindowRail />

        {/* The scene: horizon, mark, vines and birds. Decorative; the H1 carries the meaning. */}
        <div
          data-scene-box=""
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-[1vw] z-20 w-[54vw] max-w-[900px] select-none max-md:top-[calc(50svh+210px)] max-md:right-auto max-md:left-1/2 max-md:w-[min(118vw,62svh)] max-md:[--shift:-56.5%]"
          style={{ aspectRatio: `${SCENE.w} / ${SCENE.h}`, translate: `var(--shift, 0px) -${((MARK_BOX.y + MARK_BOX.h / 2) / SCENE.h) * 100}%` }}
        >
          <svg viewBox={`0 0 ${SCENE.w} ${SCENE.h}`} className="absolute inset-0 h-full w-full" style={EDGE_MASK}>
          </svg>

          <div
            data-mark-wrap=""
            className="absolute will-change-transform"
            style={{
              left: pct(MARK_BOX.x, SCENE.w),
              top: pct(MARK_BOX.y, SCENE.h),
              width: pct(MARK_BOX.w, SCENE.w),
              height: pct(MARK_BOX.h, SCENE.h),
            }}
          >
            <div data-loader-target="" className="h-full w-full">
              <MarkSvg data-mark="" className="block h-full w-full overflow-visible" />
            </div>
          </div>

          <svg viewBox={`0 0 ${SCENE.w} ${SCENE.h}`} className="absolute inset-0 h-full w-full overflow-visible" style={EDGE_MASK}>
            <g data-vines-scroll="">
              {VINES.map((v) => (
                <g key={v.id} data-vine={v.id}>
                  <path data-stem="" d={v.d} fill="none" stroke={C.stem} strokeWidth="2.8" strokeLinecap="round" />
                  {v.leaves.map((l, i) => (
                    <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.rot}) scale(${l.size})`}>
                      <path data-leaf="" data-at={l.at} d={LEAF_D} fill={l.tone ? C.leafLight : C.leaf} />
                    </g>
                  ))}
                  {v.flowers.map((fl, i) => (
                    <g key={`f${i}`} transform={`translate(${fl.x} ${fl.y}) scale(${fl.size})`}>
                      <g data-flower="" data-at={fl.at}>
                        {[0, 1, 2, 3, 4].map((p) => (
                          <ellipse
                            key={p}
                            cx="0"
                            cy="-5.6"
                            rx="4.1"
                            ry="5.6"
                            transform={`rotate(${fl.spin + p * 72})`}
                            fill={p % 2 ? C.petalShade : C.petal}
                          />
                        ))}
                        <circle r="2.7" fill={C.centre} />
                      </g>
                    </g>
                  ))}
                </g>
              ))}
            </g>
            {BIRDS.map((b) => (
              <Bird key={b.name} name={b.name} x={b.x} y={b.y} flip={b.flip} scale={b.scale} tilt={b.tilt} />
            ))}
          </svg>
        </div>

        {/* Idle runs past 5 s, so it gets a visible pause (motion rules). */}
        <button
          type="button"
          data-motion-toggle=""
          aria-pressed={motion === "paused"}
          hidden={motion === "off"}
          className="absolute bottom-6 left-8 z-30 max-md:top-[calc(100svh-60px)] max-md:bottom-auto max-md:left-3 inline-flex min-h-12 items-center gap-2 rounded-full px-4 text-[14px] text-smoky-rose transition-colors duration-150 hover:bg-tint focus-visible:shadow-[0_0_0_4px_var(--color-snow),0_0_0_7px_var(--color-spectrum)] focus-visible:outline-none xl:left-14"
        >
          <span aria-hidden="true" className="inline-flex gap-[3px]">
            {motion === "paused" ? (
              <svg width="10" height="12" viewBox="0 0 10 12"><path d="M1 1l8 5-8 5z" fill="currentColor" /></svg>
            ) : (
              <>
                <span className="h-3 w-[3px] rounded bg-current" />
                <span className="h-3 w-[3px] rounded bg-current" />
              </>
            )}
          </span>
          <span className="max-md:sr-only">{motion === "paused" ? motionToggle.play : motionToggle.pause}</span>
        </button>
        </div>

        {/* Mom's phone (beats 2 to 5) */}
        <div data-phone-box="" aria-hidden="true" className="absolute top-1/2 right-[calc(27vw-145px)] z-10 -mt-[300px] h-[600px] w-[290px] origin-top max-md:top-[280px] max-md:right-auto max-md:left-1/2 max-md:mt-0 max-md:-ml-[145px] max-md:h-[500px]">
          <div data-phone-wrap="" className="h-full w-full">
          <div data-phone="" className="h-full w-full rounded-[44px] bg-shadow-grey p-[10px] shadow-[0_30px_60px_-20px_rgba(41,37,38,0.35),inset_0_0_0_1px_rgba(255,255,255,0.09)]" style={{ transform: "translateY(110vh)" }}>
            <div data-phone-screen="" className="relative h-full w-full overflow-hidden rounded-[34px] bg-[linear-gradient(170deg,#F6EEEA_0%,#FFFCFA_60%)]">
              <div className="flex items-center justify-between px-6 pt-3 text-[12px] font-semibold text-shadow-grey">
                <span>9:41</span>
                <span className="h-[10px] w-[22px] rounded-[3px] border border-shadow-grey/60" />
              </div>
              <HomeScreen />
              {/* The app, opened from the icon */}
              <div data-app="" className="absolute inset-0 bg-snow px-5 pt-12" style={{ visibility: "hidden" }}>
                <div data-app-content="">
                  <p className="text-[12.5px] text-smoky-rose">{phone.newVisit.eyebrow}</p>
                  <h3 className="mt-0.5 text-[19px] leading-tight font-semibold text-shadow-grey">{phone.newVisit.title}</h3>
                  <div className="relative mt-4 grid h-[150px] place-items-center rounded-2xl border-[1.5px] border-dashed border-clay/35 bg-tint/50">
                    <div className="flex flex-col items-center gap-2 text-[13px] text-smoky-rose">
                      <svg width="26" height="22" viewBox="0 0 26 22" aria-hidden="true">
                        <path d="M3 6h4l2-3h8l2 3h4v13H3z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                        <circle cx="13" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                      </svg>
                      {phone.newVisit.slot}
                    </div>
                    <UploadPhoto />
                  </div>
                  <UploadRow />
                </div>
              </div>
              <PhoneLayers />
            </div>
          </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const TINTS = ["#E9DFDA", "#DDE3E8", "#E8E2D2", "#DDE4D8", "#E6DCE3", "#E3E0DA"];

/** A calm, generic home screen with one empty slot where the Bridge icon lands. */
function HomeScreen() {
  return (
    <div className="grid grid-cols-4 gap-x-[14px] gap-y-4 px-[18px] pt-10">
      {homeScreen.apps.map((name, i) =>
        name ? (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <div className="rounded-[14px]" style={{ width: ICON, height: ICON, background: TINTS[i % TINTS.length] }} />
            <span className="text-[10.5px] text-body/80">{name}</span>
          </div>
        ) : (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <div data-icon-slot="" className="relative" style={{ width: ICON, height: ICON }}>
              <div
                data-icon-bg=""
                className="absolute inset-0 rounded-[14px] border border-line bg-snow shadow-[0_2px_6px_rgba(41,37,38,0.12)]"
              />
            </div>
            <span data-icon-label="" className="text-[10.5px] font-medium text-shadow-grey">
              {homeScreen.bridge}
            </span>
          </div>
        ),
      )}
    </div>
  );
}
