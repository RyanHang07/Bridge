import { gsap } from "@/lib/gsap";
import { howItWorks as hiw } from "@/content/hero";
import { WordCheckScreen } from "@/components/app-screens/WordCheck";
import { FamilySummaryScreen } from "@/components/app-screens/FamilySummary";
import { VerifyScreen } from "@/components/app-screens/Verify";
import { ApproveScreen } from "@/components/app-screens/Approve";
import { BaCardScreen } from "@/components/app-screens/BaCard";
import { COLOR, LILAC_WASH } from "@/lib/colors";
import { isPhone, viewportPx } from "@/lib/viewport";

// How it works, "moving window" v3 (design/motion-picks.md): Mom's phone stays still while tall
// windows scroll up behind it. The phone only shows through a window (it is masked out in the
// gaps), and its screen is split at each window edge, so every screen change happens out of sight.
// It continues the hero's own scrubbed timeline, so the hand-off from the hero has no seam.

// Window geometry, as shares of the stage height. Window 0 is the hero's beat 4 window.
const WIN_TOP = 0.11;
const WIN_H = 0.82;
const GAP = 0.12; // at least WIN_TOP, so at rest no neighbouring window shows above the nav or at the bottom
const STEP = WIN_H + GAP;

// On phones the step text sits on top and a smaller, shorter phone stands below it, so the window
// is measured instead: it wraps the phone, and fades out at its top edge, so no window ever passes
// behind the text.
const PHONE = { w: 290, h: 500, textTop: 92, pad: 16, edge: 12, minScale: 0.6 };
type Geo = { top: number; h: number; gap: number };

/**
 * Lays out How it works for this screen size, and returns the window geometry in px.
 * Runs before anything is measured, and again on every refresh.
 */
export function layoutHowItWorks(q: Q, stage: HTMLElement): Geo {
  const box = q("[data-phone-box]")[0] as HTMLElement;
  const windows = q("[data-window]")[0] as HTMLElement;
  const text = q("[data-steps]")[0] as HTMLElement;
  const wins = q("[data-win]") as HTMLElement[];
  const H = stage.clientHeight;
  if (!isPhone()) {
    box.style.cssText = text.style.height = windows.style.maskImage = windows.style.webkitMaskImage = "";
    wins.forEach((w, i) => {
      w.style.top = `${(WIN_TOP + i * STEP) * 100}%`;
      w.style.height = `${WIN_H * 100}%`;
    });
    return { top: WIN_TOP * H, h: WIN_H * H, gap: GAP * H };
  }
  // The tallest step decides where the phone starts, so it stays still through all the steps.
  const steps = q("[data-step]") as HTMLElement[];
  const textH = Math.max(...steps.map((s) => (s.lastElementChild as HTMLElement).offsetTop + (s.lastElementChild as HTMLElement).offsetHeight));
  text.style.height = `${textH}px`;
  const top = PHONE.textTop + text.offsetTop + textH + 20;
  const room = viewportPx("svh") - top - 2 * PHONE.pad - PHONE.edge;
  const k = Math.max(PHONE.minScale, Math.min(1, room / PHONE.h, (stage.clientWidth - 80) / PHONE.w));
  box.style.top = `${top + PHONE.pad}px`;
  box.style.scale = `${k}`;
  const h = PHONE.h * k + 2 * PHONE.pad;
  // The next window waits below the screen; the last one is fully faded above this one.
  const gap = Math.max(40, H - top - h + 2);
  windows.style.maskImage = windows.style.webkitMaskImage = `linear-gradient(to bottom, transparent ${top - 24}px, #000 ${top}px)`;
  wins.forEach((w, i) => {
    w.style.top = `${top + i * (h + gap)}px`;
    w.style.height = `${h}px`;
  });
  return { top, h, gap };
}

// Timing, in the hero timeline's seconds.
export const HIW = {
  hold0: 1.0, // the upload step plays before the first move
  move: 1.2, // one window to the next
  hold: 0.9, // each later step's own beat
  end: 1.2, // a last hold on the loved one's screen
};
const LAST = hiw.steps.length - 1;
export const hiwLength = HIW.hold0 + LAST * HIW.move + (LAST - 1) * HIW.hold + HIW.end;
const moveAt = (i: number) => HIW.hold0 + i * (HIW.move + HIW.hold); // move i takes step i to i+1

const WINDOWS = [
  { bg: "linear-gradient(160deg, #F7E9E2, #EBD3C8)", dark: false },
  { bg: "#F3E6DF", dark: false },
  { bg: LILAC_WASH("60% 70% at 80% 30%", "60% 70% at 30% 80%"), dark: false },
  { bg: "linear-gradient(160deg, #F7E9E2, #EBD3C8)", dark: false },
  { bg: "linear-gradient(200deg, #F5EAE5, #DFC5BC)", dark: false },
  { bg: COLOR.clay, dark: true },
];

// ---------- Markup ----------

/** The left column: the chapter title, progress, and one block of text per step. */
export function HowText() {
  return (
    <div data-hiw="" className="absolute top-[22vh] left-8 z-30 w-[min(460px,40vw)] max-md:inset-x-6 max-md:top-[92px] max-md:w-auto xl:left-14" style={{ visibility: "hidden" }}>
      {/* The chapter title doubles as the step name: "How it works" on the first step, then each
          step's own name swaps into its place (Ryan, Dec 14), so there is no separate label line. */}
      <div className="max-md:flex max-md:items-center max-md:justify-between">
      <h2 className="relative h-[1.25em] max-md:grow max-md:text-[19px] overflow-hidden font-display text-[22px] tracking-[-0.03em] text-shadow-grey">
        <span className="sr-only">{hiw.title}</span>
        {hiw.steps.map((s, i) => (
          <span key={s.label} aria-hidden="true" data-name={i} className="absolute inset-x-0 top-0 block whitespace-nowrap">
            {s.name}
          </span>
        ))}
      </h2>
      <div aria-hidden="true" className="mt-4 flex gap-2 max-md:mt-0 max-md:gap-1.5">
        {hiw.steps.map((s, i) => (
          <span key={s.label} className="relative h-1 w-8 max-md:w-5 overflow-hidden rounded-full bg-line">
            <span data-dot={i} className="absolute inset-0 origin-left rounded-full bg-clay" />
          </span>
        ))}
      </div>
      </div>
      <div data-steps="" aria-hidden="true" className="relative mt-10 h-[300px] max-md:mt-4">
        {hiw.steps.map((s, i) => (
          <div key={s.label} data-step={i} className="absolute inset-0">
            <h3 className="overflow-hidden pb-[0.08em] font-display text-[44px] leading-[1.06] tracking-[-0.04em] text-balance text-shadow-grey max-md:text-[clamp(23px,7vw,30px)] max-md:tracking-[-0.03em] xl:text-[50px]">
              <span data-line="" className="block">
                {s.title}
              </span>
            </h3>
            <p className="mt-4 overflow-hidden text-[19px] max-md:mt-2 max-md:text-[16px] leading-[1.5] text-pretty text-body">
              <span data-line="" className="block">
                {s.body}
              </span>
            </p>
          </div>
        ))}
      </div>
      {/* The same steps for screen readers, in order, without the motion. */}
      <ol className="sr-only">
        {hiw.steps.map((s) => (
          <li key={s.label}>
            {s.label}. {s.title} {s.body}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The windows. The wrapper rises in the hero's beat 4; the rail inside moves through the steps. */
export function WindowRail() {
  return (
    <div data-window="" aria-hidden="true" style={{ visibility: "hidden" }} className="absolute inset-y-0 right-[4vw] z-0 w-[46vw] max-md:inset-x-3 max-md:w-auto">
      <div data-rail="" className="absolute inset-0 will-change-transform">
        {WINDOWS.map((w, i) => (
          <div
            key={i}
            data-win={i}
            className="absolute inset-x-0 rounded-[44px] max-md:rounded-[32px]"
            style={{ top: `${(WIN_TOP + i * STEP) * 100}%`, height: `${WIN_H * 100}%`, background: w.bg }}
          >
            <p className={`absolute top-6 left-7 font-mono max-md:hidden text-[13px] ${w.dark ? "text-snow/75" : "text-smoky-rose"}`}>
              {hiw.steps[i].label}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Screens 2 to 6 on the phone. Each is clipped to the window it belongs to. */
export function PhoneLayers() {
  return (
    <>
      <WordCheckScreen />
      <FamilySummaryScreen />
      <VerifyScreen />
      <ApproveScreen />
      <BaCardScreen />
    </>
  );
}

// ---------- Motion ----------

type Q = (sel: string) => Element[];

/** How much smaller the phone is drawn (1 except on phones). */
export const phoneScale = (box: HTMLElement) => Number(box.style.scale) || 1;

/**
 * Adds How it works to the hero's scrubbed timeline, starting at t0.
 * `stage` is the sticky stage; `phoneWrap` and `phoneEl` are the hero's phone.
 */
export function addHowItWorks(tl: gsap.core.Timeline, q: Q, t0: number, els: { stage: HTMLElement; phoneWrap: HTMLElement; phoneEl: HTMLElement; reduced: boolean }) {
  const { stage, phoneWrap, phoneEl, reduced } = els;
  const rail = q("[data-rail]")[0] as HTMLElement;
  const layers = [q("[data-app]")[0], ...q("[data-ly]")] as HTMLElement[];
  const steps = q("[data-step]");
  const FULL = "inset(0px 0px 0px 0px round 34px)";

  // Places the rail at step f (0 to the last), splits the screen at the window edges, and masks the phone.
  const view = { f: 0 };
  let geo = layoutHowItWorks(q, stage);
  const box = q("[data-phone-box]")[0] as HTMLElement;
  const render = () => {
    const f = view.f;
    gsap.set(rail, { y: -(geo.h + geo.gap) * f });
    if (f <= 0) {
      // Before the first move the hero owns the phone: one full screen, no mask.
      layers[0].style.clipPath = FULL;
      for (let j = 1; j < layers.length; j++) layers[j].style.visibility = "hidden";
      phoneEl.style.maskImage = phoneEl.style.webkitMaskImage = "";
      return;
    }
    // Everything below is in the phone's own px (on phones it is drawn smaller).
    const k = phoneScale(box);
    const pTop = box.offsetTop / k;
    const pH = phoneWrap.offsetHeight;
    const sTop = pTop + 10;
    const sH = pH - 20;
    const gap = geo.gap / k;
    const shown: [number, number][] = [];
    layers.forEach((ly, j) => {
      const top = (geo.top + (geo.h + geo.gap) * (j - f)) / k;
      const bot = top + geo.h / k;
      // Each screen owns its window plus half of each gap, so the screens tile the phone exactly.
      const it = Math.min(sH, Math.max(0, top - gap / 2 - sTop));
      const ib = Math.min(sH, Math.max(0, sTop + sH - (bot + gap / 2)));
      const gone = it + ib >= sH - 0.5;
      ly.style.visibility = gone ? "hidden" : "visible";
      ly.style.clipPath = `inset(${it.toFixed(1)}px 0px ${ib.toFixed(1)}px 0px)`;
      // Where this window overlaps the phone, in the phone's own coordinates.
      const a = Math.max(0, top - pTop);
      const b = Math.min(pH, bot - pTop);
      if (b > a) shown.push([a, b]);
    });
    // The phone shows only through the windows: transparent in the gaps and past the ends.
    const F = 1.5;
    const stops: string[] = [];
    let last = 0;
    shown.forEach(([a, b]) => {
      stops.push(`transparent ${last}px`, `transparent ${Math.max(last, a - F)}px`, `#000 ${a}px`, `#000 ${b}px`, `transparent ${b + F}px`);
      last = b + F;
    });
    stops.push(`transparent ${Math.max(last, pH)}px`);
    const mask = shown.length ? `linear-gradient(to bottom, ${stops.join(", ")})` : "linear-gradient(transparent, transparent)";
    phoneEl.style.maskImage = phoneEl.style.webkitMaskImage = mask;
  };

  // The text for step i swaps in as the gap crosses the phone, halfway through move i - 1.
  const swapAt = (i: number) => t0 + moveAt(i - 1) + HIW.move / 2;
  const holdStart = (i: number) => (i === 0 ? t0 : t0 + moveAt(i - 1) + HIW.move);
  const holdLen = (i: number) => (i === 0 ? HIW.hold0 : i === LAST ? HIW.end : HIW.hold);

  gsap.set(q("[data-dot]"), { scaleX: 0 });
  gsap.set(q('[data-dot="0"]'), { scaleX: 1 });
  gsap.set(q("[data-up-bar]"), { scaleX: 0 });
  gsap.set(q("[data-word]"), { opacity: 0.14 });

  if (!reduced) {
    steps.forEach((s, i) => i > 0 && gsap.set(s.querySelectorAll("[data-line]"), { yPercent: 110 }));
    q("[data-name]").forEach((n, i) => i > 0 && gsap.set(n, { yPercent: 110 }));
    for (let i = 0; i < LAST; i++) {
      tl.fromTo(view, { f: i }, { f: i + 1, duration: HIW.move, ease: "power1.inOut", onUpdate: render, immediateRender: false }, t0 + moveAt(i));
    }
    for (let i = 1; i <= LAST; i++) {
      const at = swapAt(i);
      tl.to(steps[i - 1].querySelectorAll("[data-line]"), { yPercent: -110, duration: 0.3, stagger: 0.04, ease: "power2.in" }, at - 0.32)
        .to(steps[i].querySelectorAll("[data-line]"), { yPercent: 0, duration: 0.45, stagger: 0.06, ease: "power2.out" }, at)
        .to(q(`[data-name="${i - 1}"]`), { yPercent: -110, duration: 0.3, ease: "power2.in" }, at - 0.32)
        .to(q(`[data-name="${i}"]`), { yPercent: 0, duration: 0.45, ease: "power2.out" }, at)
        .to(q(`[data-dot="${i}"]`), { scaleX: 1, duration: 0.3, ease: "power2.out" }, at);
    }
  } else {
    // Reduced motion: the windows cut between steps, and the text crossfades. No travel.
    steps.forEach((s, i) => i > 0 && gsap.set(s, { autoAlpha: 0 }));
    q("[data-name]").forEach((n, i) => i > 0 && gsap.set(n, { autoAlpha: 0 }));
    for (let i = 1; i <= LAST; i++) {
      const at = swapAt(i);
      tl.fromTo(view, { f: i - 1 }, { f: i, duration: 0.01, onUpdate: render, immediateRender: false }, at)
        .to(steps[i - 1], { autoAlpha: 0, duration: 0.3 }, at)
        .to(steps[i], { autoAlpha: 1, duration: 0.3 }, at)
        .to(q(`[data-name="${i - 1}"]`), { autoAlpha: 0, duration: 0.3 }, at)
        .to(q(`[data-name="${i}"]`), { autoAlpha: 1, duration: 0.3 }, at)
        .to(q(`[data-dot="${i}"]`), { scaleX: 1, duration: 0.3 }, at);
    }
  }

  // Each screen's own beat, scrubbed while it sits in its window.
  const beat = (i: number, at = 0.08, share = 0.8) => [holdStart(i) + holdLen(i) * at, holdLen(i) * share] as const;
  {
    const [s, d] = beat(0, 0.02, 0.85);
    tl.fromTo(q("[data-up-photo]"), { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: d * 0.4, ease: "power2.out" }, s)
      .fromTo(q("[data-up-row]"), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: d * 0.3, ease: "power2.out" }, s + d * 0.3)
      .to(q("[data-up-bar]"), { scaleX: 1, duration: d * 0.5 }, s + d * 0.5);
  }
  {
    // Mom taps "deltoid" just before the step ends, so the window leaves on her answer.
    const [s, d] = beat(1, 0.25, 0.3);
    tl.fromTo(q("[data-chip-fill]"), { autoAlpha: 0 }, { autoAlpha: 1, duration: d }, s);
  }
  {
    const [s, d] = beat(2, -0.25, 1);
    const words = q('[data-stream="en"] [data-word]');
    tl.to(words, { opacity: 1, duration: 0.1, stagger: d / words.length }, s);
  }
  {
    // The plainer words go in for the tricky term.
    const [s, d] = beat(3, 0.35, 0.3);
    tl.fromTo(q("[data-plainer]"), { autoAlpha: 0 }, { autoAlpha: 1, duration: d }, s);
  }
  {
    // Approve is tapped, and the undo starts counting down.
    const [s, d] = beat(4, 0.2, 0.8);
    tl.fromTo(q("[data-undo]"), { autoAlpha: 0 }, { autoAlpha: 1, duration: d * 0.2 }, s)
      .fromTo(q("[data-undo-bar]"), { scaleX: 1 }, { scaleX: 0.4, duration: d * 0.8, ease: "none" }, s + d * 0.2)
      .fromTo(q("[data-undo-count]"), { textContent: 10 }, { textContent: 4, snap: { textContent: 1 }, duration: d * 0.8, ease: "none" }, s + d * 0.2);
  }
  {
    const [s, d] = beat(LAST, -0.35, 0.95);
    const words = q('[data-stream="vi"] [data-word]');
    tl.to(words, { opacity: 1, duration: 0.1, stagger: d / words.length }, s);
  }

  // Keep the timeline exactly hiwLength long from t0, whatever the beats above add.
  const end = t0 + hiwLength;
  if (tl.duration() < end) tl.to({}, { duration: end - tl.duration() });

  return {
    layout: () => void (geo = layoutHowItWorks(q, stage)),
    refresh: render,
  };
}
