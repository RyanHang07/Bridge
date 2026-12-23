"use client";

// The app shell (/app): demo mode, your side and your loved one's phone together, so anyone can see
// the note travel from one to the other.
//   wide     your desktop layout (or phone), with their phone next to it
//   tablet   two phones side by side
//   phone    one screen at a time, with a toggle
// Your loved one only ever has a phone. The walkthrough plays the same screens a visitor can use.

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { call911, familyUpdate, shell } from "@/content/app";
import { questionsText, updateSections, updateText } from "@/content/demo/update";
import { walkthrough } from "@/content/walkthrough";
import { backTranslation } from "@/content/demo/case1";
import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";
import { useSessionChoice } from "@/lib/session";
import { DesktopLayout, PhoneFrame } from "./Frames";
import { BaDoneScreen, BaHelloScreen, BaImportantScreen, BaMedicineScreen, BaWaitingScreen } from "./screens/Ba";
import { PairScreen, TheirCodeScreen, TheirLanguageScreen, TheirSetupScreen } from "./screens/Setup";
import { ApproveScreen, ProgressScreen, ScopeScreen, SplitScreen, UnreadableScreen, UploadScreen, VerifyScreen, WordCheckScreen, StepContext, type View } from "./screens/Family";
import { Segmented } from "./ui";
import { heldLine, questionList, useDemo, type Demo } from "./useDemo";
import { BaTeachScreen } from "./screens/Teach";
import { ring, Side, useMedia, useScreenChange } from "./shell";
import { useWalkthrough, WalkthroughBar } from "./Walkthrough";

type Lang = "vi" | "es";

function YourStep({ demo, view, lang, onSeeTheirs }: { demo: Demo; view: View; lang: Lang; onSeeTheirs?: () => void }) {
  switch (demo.step) {
    case "scope":
      return <ScopeScreen view={view} onStart={demo.start} />;
    case "pair":
      return <PairScreen view={view} person={demo.person} onChange={demo.setPerson} theirDone={demo.theirDone} onPair={demo.pair} onSkip={demo.skipSetup} onSeeTheirs={onSeeTheirs} />;
    case "upload":
      return <UploadScreen view={view} onUse={demo.useNote} onMissing={() => demo.go("missing")} />;
    case "missing":
      return <UnreadableScreen view={view} onRetake={() => demo.go("upload")} onContinue={demo.continueWithMissing} />;
    case "progress":
      return <ProgressScreen view={view} lang={lang} needsYou={demo.needsWord} replay={{ at: demo.replay, onNext: demo.nextReplay, onSkip: demo.skipReplay }} />;
    case "word":
      return <WordCheckScreen view={view} onConfirm={demo.confirmWord} />;
    case "results": {
      const qs = questionList(demo, lang);
      return (
        <SplitScreen
          view={view}
          lang={lang}
          missing={demo.missing}
          pronoun={demo.person.pronoun}
          onNext={() => demo.go("verify")}
          chat={{
            asked: demo.asked,
            questions: qs.active.map((q) => q.id),
            onAsk: demo.ask,
            onAdd: demo.addQuestion,
            pronoun: demo.person.pronoun,
            clinic: { ...qs, onEdit: demo.editQuestion, onRemove: demo.removeQuestion, onRestore: demo.restoreQuestion },
          }}
        />
      );
    }
    case "verify":
      return <VerifyScreen view={view} lang={lang} plainer={demo.plainer} onPlainer={demo.setPlainer} onNext={() => demo.go("approve")} />;
    case "approve":
      return (
        <ApproveScreen
          view={view}
          missing={demo.missing}
          held={heldLine(demo, lang)}
          time={demo.amloTime}
          onTime={demo.setAmloTime}
          share={demo.share}
          endsAt={demo.endsAt}
          onApprove={demo.approve}
          onUndo={demo.undo}
          onSeeTheirs={onSeeTheirs}
          after={afterShare(demo, lang)}
        />
      );
  }
}

const STEP_OF: Record<Demo["step"], number> = { scope: -1, pair: 0, upload: 1, missing: 1, progress: 1, word: 1, results: 2, verify: 3, approve: 4 };

/** Your side, with the step it's on for the app bar's step track (all done once shared). */
function YourScreen(p: { demo: Demo; view: View; lang: Lang; onSeeTheirs?: () => void }) {
  const at = p.demo.share === "shared" ? 5 : STEP_OF[p.demo.step];
  return (
    <StepContext.Provider value={at}>
      <YourStep {...p} />
    </StepContext.Provider>
  );
}

/** The family update and the saved questions, as the exact text a caregiver copies. */
function afterShare(demo: Demo, lang: Lang) {
  const questions = questionList(demo, lang).active;
  return {
    update: updateText(updateSections(lang, demo.missing, demo.person.pronoun), demo.person.name.trim(), familyUpdate),
    questions,
    questionsText: questionsText(questions, familyUpdate.questions.heading),
    teach: demo.teach,
  };
}

/** `waits`: side by side, their phone stays quiet until a caregiver shares. Alone, it's a preview. */
function TheirScreen({ demo, lang, waits, setLang, onSeeYours }: { demo: Demo; lang: Lang; waits: boolean; setLang: (l: Lang) => void; onSeeYours?: () => void }) {
  const shared = demo.share === "shared";
  // Onboarding comes first, on their phone: a helper sets it up, then it shows the pairing code.
  if (!demo.langPicked)
    return (
      <TheirLanguageScreen
        lang={lang}
        onPick={(l) => {
          setLang(l);
          demo.pickLang();
        }}
      />
    );
  if (!demo.theirDone) return <TheirSetupScreen lang={lang} person={demo.person} onChange={demo.setPerson} onDone={demo.theirSave} />;
  if (!demo.paired) return <TheirCodeScreen lang={lang} />;
  if (waits && !shared) return <BaWaitingScreen text={demo.share === "undo" ? walkthrough.sending : walkthrough.waiting} sending={demo.share === "undo"} />;
  const p = { view: "phone" as const, lang, person: demo.person, tag: shared ? walkthrough.sharedTag : undefined, onNext: () => demo.setBa(demo.ba + 1) };
  const screen = demo.screens[Math.min(demo.ba, demo.screens.length - 1)];
  if (screen === "hello") return <BaHelloScreen {...p} oneButton />;
  if (screen === "medicine") return <BaMedicineScreen key={lang} {...p} plainer={demo.plainer !== false} />;
  if (screen === "amlodipine" && demo.amloTime) return <BaMedicineScreen key={`${lang}-amlo`} {...p} amlo={demo.amloTime} />;
  if (screen === "teach-medicine" || screen === "teach-warning") {
    const id = screen === "teach-medicine" ? "medicine" : "warning";
    return <BaTeachScreen key={`${lang}-${id}`} {...p} id={id} result={demo.teach[id]} onResult={(r) => demo.teachResult(id, r)} />;
  }
  if (screen === "important") return <BaImportantScreen key={lang} {...p} ping={{ state: demo.ping, onCall: demo.tap911, onAnswer: demo.answerPing, onSeeYours }} />;
  return <BaDoneScreen key={lang} {...p} missing={demo.missing} onAgain={() => demo.setBa(0)} />;
}

/** Simulated: the text their phone would send you after they tap Call 911. Says "tapped",
 * never "called"; no green, no checkmarks; never red either (that's the 911 card's alone). */
function PingNotice({ demo, lang }: { demo: Demo; lang: Lang }) {
  const name = demo.person.name.trim() || walkthrough.lovedOne;
  const time = new Date(demo.tapped911).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return (
    <div data-ping-notice="" role="alert" className="sticky top-0 z-20 m-3 rounded-2xl bg-shadow-grey px-4 py-3 text-white shadow-[0_16px_32px_-18px_rgba(41,37,38,0.7)]">
      <p className="text-[12.5px] font-medium text-white/75">
        {call911.from(name)} · {call911.simulated}
      </p>
      <p lang={lang} className="mt-1 text-[15px] leading-snug">
        {call911.message[lang](name, time)}
      </p>
      <p className="mt-0.5 text-[15px] leading-snug font-semibold">{call911.message.en(name, time)}</p>
      <button
        type="button"
        onClick={demo.dismissPing}
        className="mt-2 inline-flex h-12 items-center rounded-[12px] border border-white/40 px-4 text-[15px] font-medium focus-visible:shadow-[0_0_0_3px_var(--color-spectrum)] focus-visible:outline-none"
      >
        {call911.gotIt}
      </button>
    </div>
  );
}

export function AppShell() {
  const [chosenView, setView] = useSessionChoice("bridge:view", shell.view.options, "desktop");
  const [side, setSide] = useSessionChoice("bridge:side", shell.side.options, "you");
  const [lang, setLang] = useSessionChoice("bridge:lang", shell.language.options, "vi");
  const [open, setOpen] = useState(false);
  const both = useMedia("(min-width: 768px)");
  const wide = useMedia("(min-width: 1180px)");
  // The server can't know the screen size, so it draws phones. On a wide screen that would jump to the
  // desktop layout a moment later, so the stage stays hidden there until the page knows (`wide`).
  const view: View = wide && chosenView === "desktop" ? "desktop" : "phone";

  const demo = useDemo();
  const stage = useRef<HTMLElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const letter = useRef<HTMLDivElement>(null);
  const w = useWalkthrough(demo, backTranslation[lang].some((r) => r.confidence === "low"), stage, dot, setSide);

  // The shared cards cross from your side to their phone, once, when the undo time is up.
  const shared = demo.share === "shared";
  useLayoutEffect(() => {
    if (!shared || !letter.current || prefersReducedMotion()) return;
    const hello = stage.current?.querySelector('[data-side="loved-one"] [data-screen] > *');
    const from = stage.current?.querySelector('[data-side="you"] [data-frame]')?.getBoundingClientRect();
    const to = stage.current?.querySelector('[data-side="loved-one"] [data-frame]')?.getBoundingClientRect();
    if (!from || !to || !hello) return;
    const el = letter.current;
    const y = from.top + from.height * 0.55;
    const tl = gsap
      .timeline()
      .set(el, { x: from.left + from.width * 0.6, y, opacity: 0, scale: 0.9, rotation: -4 })
      .to(el, { opacity: 1, scale: 1, duration: 0.25, ease: "power2.out" })
      .to(el, { x: to.left + to.width / 2 - 60, y: to.top + to.height * 0.36, rotation: 0, duration: 0.9, ease: "power2.inOut" })
      .to(el, { opacity: 0, scale: 0.86, duration: 0.3, ease: "power2.in" })
      .fromTo(hello, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out", clearProps: "all", immediateRender: true }, "-=0.2");
    return () => {
      tl.kill();
      gsap.set(hello, { clearProps: "all" });
      gsap.set(el, { opacity: 0 });
    };
  }, [shared]);

  // A new screen starts at its top, and keyboard users keep their place: focus moves to the screen.
  const yourKey = `${demo.step}:${demo.share === "idle"}`;
  const theirKey = `${demo.langPicked}:${demo.theirDone}:${demo.paired}:${shared}:${demo.ba}`;
  const playing = useRef(false);
  useEffect(() => {
    playing.current = w.running;
  });
  useScreenChange(stage, "you", yourKey, playing);
  useScreenChange(stage, "loved-one", theirKey, playing);

  // Any real tap or key inside a screen takes over from the walkthrough (its own taps are not real events).
  const takeOver = (e: React.SyntheticEvent) => {
    if (w.running && e.nativeEvent.isTrusted) w.pause();
  };

  const showYou = both || side === "you";
  const showThem = both || side === "loved-one";
  const yours = (
    <>
      {demo.ping === "texted" ? <PingNotice demo={demo} lang={lang} /> : null}
      <YourScreen key={demo.epoch} demo={demo} view={view} lang={lang} onSeeTheirs={both ? undefined : () => setSide("loved-one")} />
    </>
  );

  return (
    <div className="flex min-h-svh flex-col bg-tint [--chrome:202px] md:[--chrome:264px] short:[--chrome:187px]">
      <header className="relative z-20 border-b border-line bg-snow">
        <div className="flex h-16 items-center justify-between gap-x-2 px-3 md:h-[72px] short:h-14 md:gap-x-6 md:px-8">
          <Link href="/" className={`inline-flex min-h-12 items-center min-w-12 gap-2 rounded-lg max-md:justify-center md:pr-2 text-[15px] font-medium text-clay underline-offset-4 hover:underline ${ring}`}>
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M8.5 2.5L4 7l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="max-md:sr-only">{shell.back}</span>
          </Link>
          <h1 className="sr-only">{shell.heading}</h1>
          <div className="md:hidden">
            <Segmented hideLabel label={shell.side.label} options={shell.side.options} value={side} onChange={setSide} />
          </div>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="demo-switches"
            onClick={() => setOpen((o) => !o)}
            className={`inline-flex min-h-12 items-center rounded-full px-3 text-[15px] font-medium text-shadow-grey md:hidden ${ring}`}
          >
            {open ? shell.settingsClose : shell.settingsOpen}
          </button>
          <div
            id="demo-switches"
            className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-full flex-col gap-3 border-b border-line bg-snow px-5 py-4 shadow-[0_24px_40px_-28px_rgba(41,37,38,0.5)] md:static md:flex md:flex-row md:items-center md:gap-x-6 md:border-0 md:p-0 md:shadow-none`}
          >
            <div className="max-[1179.98px]:hidden">
              <Segmented label={shell.view.label} options={shell.view.options} value={chosenView} onChange={setView} />
            </div>
            <Segmented label={shell.language.label} options={shell.language.options} value={lang} onChange={setLang} />
          </div>
        </div>
      </header>
      <WalkthroughBar w={w} />
      <main
        ref={stage}
        onPointerDownCapture={takeOver}
        onKeyDownCapture={takeOver}
        className={`mx-auto flex w-full flex-1 justify-center md:gap-6 md:px-6 md:py-5 short:py-2.5 lg:gap-12 ${wide ? "" : "min-[1180px]:invisible"} ${view === "desktop" ? "max-w-[1600px] xl:gap-8" : ""}`}
      >
        {showYou ? (
          <Side side="you" title={walkthrough.you} className={view === "desktop" ? "flex-1" : "w-full md:max-w-[390px]"}>
            {view === "desktop" ? (
              <DesktopLayout label={shell.regionLabel.you}>{yours}</DesktopLayout>
            ) : (
              <PhoneFrame fit label={shell.regionLabel.you}>
                {yours}
              </PhoneFrame>
            )}
          </Side>
        ) : null}
        {showThem ? (
          <Side side="loved-one" title={walkthrough.lovedOne} className="w-full md:max-w-[390px]">
            <PhoneFrame fit label={shell.regionLabel["loved-one"]}>
              <TheirScreen key={demo.epoch} demo={demo} lang={lang} waits={both} setLang={setLang} onSeeYours={both ? undefined : () => setSide("you")} />
            </PhoneFrame>
          </Side>
        ) : null}
      </main>
      <div ref={letter} aria-hidden="true" className="pointer-events-none fixed top-0 left-0 z-30 w-[120px] rounded-2xl border border-line bg-white p-3 opacity-0 shadow-[0_20px_40px_-18px_rgba(41,37,38,0.5)]">
        <div className="h-8 rounded-lg bg-tint" />
        <div className="mt-2 h-2 w-4/5 rounded-full bg-clay/70" />
        <div className="mt-1.5 h-2 w-3/5 rounded-full bg-line" />
      </div>
      <div ref={dot} aria-hidden="true" data-touch-dot="" className="pointer-events-none fixed -top-5 -left-5 z-40 size-10 rounded-full border-2 border-spectrum bg-spectrum/25 opacity-0" />
    </div>
  );
}
