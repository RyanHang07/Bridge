"use client";

// The family's screens (you and a caregiver). Denser, efficient, in control.
// Sora for headlines (one weight), Hanken for everything else. Case 1 only.

import Link from "next/link";
import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";
import { MarkSvg } from "@/components/ui/Mark";
import { approve, chat as chatCopy, demoLabel, yourSteps, handoff, emergency, medCard, progress, scope, split, unreadable, upload, verify, wordCheck } from "@/content/app";
import { backTranslation, medline, missingLines, noteLines, outputs, pillLooks, summarySections, type Lang, type MedicineCard } from "@/content/demo/case1";
import { MedCard } from "../MedCard";
import { MealText } from "../MealText";
import { saysDose } from "@/lib/meal";
import { QuestionsBox, UpdateBox } from "../FamilyUpdate";
import type { Question } from "@/content/demo/questions";
import { teachYours, type TeachId, type TeachResult } from "@/content/demo/teachback";
import { withPronoun } from "@/content/demo/pronoun";
import { TIME_SLOTS, TIME_WORDS, type TimeSlot } from "@/lib/own/pipeline";
import type { Pronoun } from "@/content/onboarding";
import { AskPanel, type ChatProps } from "../Chat";
import { ActionBar, Button, Cite, Confidence, DemoLabel, EmergencyCard, FlagRow, Placeholder, PlayIcon, SourceChip, SourceLine, Step } from "../ui";
import { audioFor, useClip } from "./Ba";

/** The recorded outputs call the elder "Bà"; on screen the app uses the generic role. */
const generic = (s: string) => s.replace(/Bà/g, "your loved one");

export type View = "phone" | "desktop";

/** Which of your steps the demo is on (-1 before the first, names.length when all are done). Unset outside /app. */
export const StepContext = createContext<number | null>(null);

/** Desktop app bar: where you are in your steps, done ones filled, the current one named. */
// The step the track last showed. Each screen has its own app bar, so the track remounts on every
// step; this is how it knows where it came from.
let lastStep: number | null = null;

function StepTrack({ at }: { at: number }) {
  const n = yourSteps.names.length;
  const ref = useRef<HTMLDivElement>(null);
  // Read once, before any effect updates it (an effect that runs twice in development still sees it).
  const [from] = useState(() => lastStep);
  const text = at >= n ? yourSteps.done : at >= 0 ? yourSteps.now(at, n, yourSteps.names[at]) : yourSteps.before(n);
  // Forward: the newly reached segments fill from the left, then the words fade in. Back: the words
  // only. Fixed sizes, so nothing beside it moves. No bounce; still under reduced motion.
  useLayoutEffect(() => {
    lastStep = at;
    const el = ref.current;
    if (!el || from === null || from === at || prefersReducedMotion()) return;
    const q = gsap.utils.selector(el);
    const tl = gsap.timeline();
    for (let i = Math.max(from + 1, 0); i <= Math.min(at, n - 1); i++) tl.from(q(`[data-step-fill="${i}"]`), { scaleX: 0, duration: 0.4, ease: "power2.inOut" }, ">-0.25");
    tl.from(q("[data-step-text]"), { opacity: 0, duration: 0.3, ease: "power2.out" }, 0);
    return () => {
      tl.progress(1).kill();
    };
  }, [at, n, from]);
  return (
    <div ref={ref} role="group" aria-label={yourSteps.label} className="ml-auto flex w-[200px] flex-col gap-1.5">
      <p className="sr-only" aria-live="polite">
        {text}
      </p>
      {/* The count on the left, the step's name on the right, over the bar. */}
      <p data-step-text="" aria-hidden="true" className="flex justify-between gap-3 text-[13px] leading-none whitespace-nowrap">
        <span className="font-semibold text-smoky-rose tabular-nums">{at >= 0 && at < n ? yourSteps.count(at, n) : yourSteps.before(n)}</span>
        <span className="font-semibold text-shadow-grey">{at >= n ? yourSteps.done : at >= 0 ? yourSteps.names[at] : ""}</span>
      </p>
      <ol aria-hidden="true" data-steps={at} className="flex gap-1">
        {yourSteps.names.map((s, i) => (
          <li key={s} data-step-state={i < at ? "done" : i === at ? "now" : "next"} className="relative h-1 flex-1 overflow-hidden rounded-full bg-line">
            {i <= at ? <span data-step-fill={i} className="absolute inset-0 origin-left rounded-full bg-clay" /> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function AppBar({ view, right, label = demoLabel }: { view: View; right?: ReactNode; label?: string }) {
  const at = useContext(StepContext);
  return (
    <header className={`flex items-center gap-3 ${view === "phone" ? "px-5 pb-3" : "border-b border-line bg-white px-8 py-4"}`}>
      <MarkSvg className="h-6 w-auto" />
      <span className="font-display text-[17px] text-shadow-grey">Bridge</span>
      {view !== "phone" && at !== null ? <StepTrack at={at} /> : <DemoLabel text={label} className="ml-auto" />}
      {right}
    </header>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-[13px] font-medium text-smoky-rose">{children}</p>;
}

export function H({ children, big }: { children: ReactNode; big?: boolean }) {
  return <h2 className={`font-display ${big ? "text-[34px] leading-[1.12]" : "text-[24px] leading-tight"} tracking-[-0.02em] text-shadow-grey`}>{children}</h2>;
}

/** A few lines of the note, as the photo shows them. */
function NoteSnippet({ from, to, highlight, cut }: { from: number; to: number; highlight?: number[]; cut?: boolean }) {
  const lines = noteLines.filter((l) => l.n >= from && l.n <= to);
  return (
    <div className="relative overflow-hidden rounded-xl border border-line bg-paper px-3 py-2.5 font-mono text-[11.5px] leading-[1.55] text-ink">
      {lines.map((l) => (
        <p key={l.n} className={`whitespace-pre ${highlight?.includes(l.n) ? "-mx-1 rounded bg-[#E6E6FF] px-1" : ""}`}>
          {l.text || " "}
        </p>
      ))}
      {cut ? (
        <div className="absolute inset-x-0 bottom-0 h-10" style={{ background: "linear-gradient(transparent, #2925260F)", clipPath: "polygon(0 60%, 8% 40%, 17% 70%, 26% 45%, 36% 75%, 47% 50%, 58% 72%, 69% 42%, 80% 68%, 91% 48%, 100% 64%, 100% 100%, 0 100%)" }} />
      ) : null}
    </div>
  );
}

/* ---------- Orient ---------- */

export function ScopeScreen({ view, onStart }: { view: View; onStart?: () => void }) {
  const hint = useId();
  const phone = view === "phone";
  const start = (
    <Button data-tap="start" onClick={onStart} disabled={!onStart}>
      {scope.start}
    </Button>
  );
  const ownKey = (
    <>
      <Link
        href="/app/own"
        aria-describedby={hint}
        className="inline-flex h-12 items-center justify-center rounded-[14px] border border-line bg-white px-5 text-[15px] font-medium text-shadow-grey hover:border-clay/40 focus-visible:shadow-[0_0_0_3px_var(--color-snow),0_0_0_6px_var(--color-spectrum)] focus-visible:outline-none"
      >
        {scope.ownKey}
      </Link>
      <p id={hint} className={`text-[13px] text-smoky-rose ${phone ? "text-center" : "order-first"}`}>
        {scope.ownKeyHint}
      </p>
    </>
  );
  return (
    <div className="flex min-h-full flex-col">
      <AppBar view={view} />
      <div className={phone ? "flex flex-1 flex-col px-5 pt-6 pb-6" : "mx-auto flex w-full max-w-[760px] flex-1 flex-col px-8 pt-12 pb-8"}>
        <Eyebrow>{scope.eyebrow}</Eyebrow>
        <div className="mt-1">
          <H big>{scope.title}</H>
        </div>
        <p className={`mt-3 ${phone ? "text-[16px]" : "text-[18px]"} leading-relaxed text-body`}>{scope.body}</p>
        <ul className={`mt-6 grid gap-3 ${phone ? "" : "grid-cols-3"}`}>
          {scope.points.map((p, i) => (
            <li key={p.title} className="rounded-2xl border border-line bg-white px-4 py-3.5">
              <span className="font-mono text-[12px] text-smoky-rose">0{i + 1}</span>
              <p className="mt-1 text-[15.5px] font-semibold text-shadow-grey">{p.title}</p>
              <p className="mt-0.5 text-[14px] leading-snug text-body">{p.text}</p>
            </li>
          ))}
        </ul>
      </div>
      <ActionBar view={view} aside={ownKey}>
        {start}
      </ActionBar>
    </div>
  );
}

/** With `onUse` (the demo) the slot shows the demo note itself; without it, the empty slot and reading state. */
export function UploadScreen({ view, onUse, onMissing }: { view: View; onUse?: () => void; onMissing?: () => void }) {
  const phone = view === "phone";
  return (
    <div className="flex min-h-full flex-col">
      <AppBar view={view} />
      <div className={phone ? "flex flex-1 flex-col px-5 pt-6 pb-6" : "mx-auto flex w-full max-w-[760px] flex-1 flex-col px-8 pt-8 pb-6"}>
        <Eyebrow>{upload.eyebrow}</Eyebrow>
        <div className="mt-1">
          <H>{upload.title}</H>
        </div>
        {onUse ? (
          <>
            <div className={`relative mt-5 overflow-hidden rounded-[22px] bg-tint px-6 pt-6 ${phone ? "h-[300px]" : "h-[320px]"}`}>
              <div className="mx-auto max-w-[420px] -rotate-1 shadow-[0_18px_36px_-22px_rgba(41,37,38,0.5)]">
                <NoteSnippet from={1} to={17} />
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-white px-5 py-3">
                <p className="text-[15.5px] font-semibold text-shadow-grey">{upload.demoSlot}</p>
                <p className="text-[13.5px] leading-snug text-smoky-rose">{upload.demoSlotHint}</p>
              </div>
            </div>
          </>
        ) : (
          <>
        <button
          type="button"
          className={`mt-5 flex flex-col items-center justify-center gap-3 rounded-[22px] border-2 border-dashed border-clay/35 bg-tint text-center ${phone ? "h-[300px]" : "h-[320px]"} focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_var(--color-spectrum)]`}
        >
          <span className="flex size-14 items-center justify-center rounded-full bg-white text-clay">
            <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
              <circle cx="12" cy="13.2" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
            </svg>
          </span>
          <span className="text-[17px] font-semibold text-shadow-grey">{upload.slot}</span>
          <span className="text-[14px] text-smoky-rose">{upload.slotHint}</span>
        </button>
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14.5px] font-semibold text-shadow-grey">{upload.fileName}</p>
            <p className="mt-0.5 text-[13px] text-smoky-rose">{upload.reading}</p>
            <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-line">
              <div className="h-full w-[38%] rounded-full bg-clay" />
            </div>
          </div>
        </div>
        <div className={phone ? "mt-auto pt-6" : "mt-6"}>
          <Button variant="secondary" className={phone ? "w-full" : ""}>
            {upload.demoNote}
          </Button>
        </div>
          </>
        )}
      </div>
      {onUse ? (
        <ActionBar
          view={view}
          aside={
            <Button variant="secondary" onClick={onMissing}>
              {upload.tryMissing}
            </Button>
          }
        >
          <Button data-tap="use-note" onClick={onUse}>
            {upload.demoNote}
          </Button>
        </ActionBar>
      ) : null}
    </div>
  );
}

export function UnreadableScreen({ view, onRetake, onContinue }: { view: View; onRetake?: () => void; onContinue?: () => void }) {
  const phone = view === "phone";
  return (
    <div className="flex min-h-full flex-col">
      <AppBar view={view} />
      <div className={phone ? "flex flex-1 flex-col px-5 pt-6 pb-6" : "mx-auto grid w-full max-w-[900px] flex-1 grid-cols-[1fr_360px] gap-10 px-8 pt-14 pb-12"}>
        <div className="flex flex-col">
          <Eyebrow>{unreadable.eyebrow}</Eyebrow>
          <div className="mt-1">
            <H>{unreadable.title}</H>
          </div>
          <p className="mt-2 text-[16px] leading-relaxed text-body">{unreadable.body}</p>
          <p className="mt-3 flex gap-2.5 rounded-xl border border-[#F0D9A8] bg-[#FFF6E5] px-3.5 py-3 text-[14.5px] leading-snug text-[#5C3D00]">
            <svg width="14" height="14" viewBox="0 0 12 12" aria-hidden="true" className="mt-[3px] flex-none">
              <path d="M6 1l5 9H1z" fill="#8A5A00" />
            </svg>
            {unreadable.missing}
          </p>
          {phone ? (
            <div className="mt-4">
              <NoteSnippet from={9} to={16} cut />
            </div>
          ) : null}
          <p className="mt-4 text-[14px] leading-snug text-smoky-rose">{unreadable.tips}</p>
        </div>
        {!phone ? (
          <div>
            <NoteSnippet from={1} to={16} cut />
          </div>
        ) : null}
      </div>
      <ActionBar
        view={view}
        aside={
          <Button data-tap="continue" onClick={onContinue} variant="secondary">
            {unreadable.continueAnyway}
          </Button>
        }
      >
        <Button onClick={onRetake}>{unreadable.retake}</Button>
      </ActionBar>
    </div>
  );
}

/* ---------- Ask ---------- */

/**
 * `needsYou`: a word needs checking mid-run, so the screen hands you to it. `replay` (the demo) taps
 * through the recorded steps: `at` is the step in progress. Skip still stops at the word check.
 */
export function ProgressScreen({
  view,
  lang,
  failed,
  needsYou,
  replay,
}: {
  view: View;
  lang: Lang;
  failed?: boolean;
  needsYou?: boolean;
  replay?: { at: number; onNext: () => void; onSkip: () => void };
}) {
  const phone = view === "phone";
  const at = replay?.at ?? 0;
  const replayed = progress.steps.map((_, i) => (i < at ? "done" : i > at || needsYou ? "waiting" : "active") as "done" | "active" | "waiting");
  const states = replay ? replayed : failed ? (["done", "done", "done", "failed"] as const) : (["done", "done", "active", "waiting"] as const);
  return (
    <div className="flex min-h-full flex-col">
      <AppBar view={view} />
      <div className={phone ? "flex flex-1 flex-col px-5 pt-6 pb-6" : "mx-auto flex w-full max-w-[560px] flex-1 flex-col px-8 pt-12 pb-8"}>
        <Eyebrow>{progress.eyebrow}</Eyebrow>
        <div className="mt-1">
          <H>{progress.title}</H>
        </div>
        <p className="mt-2 inline-flex w-fit items-center gap-2 rounded-full bg-tint px-3 py-1 text-[12.5px] font-medium text-clay">
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2.5 6a3.5 3.5 0 106-2.5M8.5 1v2.5H6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {progress.replay}
        </p>
        <ol className="mt-5 divide-y divide-line rounded-2xl border border-line bg-white px-4">
          {progress.steps.map((s, i) => (
            <Step key={s.label} label={s.label} detail={i === 3 ? progress.stepDetailWriting[lang] : s.detail} state={states[i]} />
          ))}
        </ol>
        {failed ? (
          <div className="mt-4 rounded-2xl border border-[#F0D3B0] bg-[#FFF8EE] px-4 py-3 text-[14.5px] leading-snug text-body">
            {progress.failed}
            <div className="mt-3">
              <Button>{progress.retry}</Button>
            </div>
          </div>
        ) : null}
        <div className={`flex flex-col gap-3 ${phone ? "mt-auto pt-6" : "mt-8"}`}>
          {needsYou && !failed ? (
            <div role="status" className="flex items-center gap-3 rounded-2xl border-[1.5px] border-spectrum bg-[#F4F4FF] px-4 py-3">
              <span className="size-2.5 flex-none rounded-full bg-spectrum" aria-hidden="true" />
              <div>
                <p className="text-[15px] font-semibold text-shadow-grey">{progress.needsYou}</p>
                <p className="text-[13px] text-body">{replay ? progress.waits : progress.needsYouDetail}</p>
              </div>
            </div>
          ) : null}
          {replay ? null : (
            <Button variant="secondary" className="w-full">
              {progress.cancel}
            </Button>
          )}
        </div>
      </div>
      {replay ? (
        <ActionBar
          view={view}
          aside={
            needsYou ? null : (
              <Button variant="quiet" onClick={replay.onSkip}>
                {progress.skip}
              </Button>
            )
          }
        >
          <Button data-tap="progress-next" onClick={replay.onNext}>
            {needsYou ? progress.checkWord : at === progress.steps.length - 1 ? progress.finish : progress.next}
          </Button>
        </ActionBar>
      ) : null}
    </div>
  );
}

/** With `onConfirm` (the demo) nothing is picked for you, and the run waits for the word. */
export function WordCheckScreen({ view, onConfirm }: { view: View; onConfirm?: () => void }) {
  const phone = view === "phone";
  const w = wordCheck;
  const [picked, setPicked] = useState<string>(onConfirm ? "" : w.picked);
  const [typed, setTyped] = useState("");
  const otherId = useId();
  const word = picked === "Other" ? typed.trim() : picked;
  const matches = word.toLowerCase() === w.unclearWord;
  return (
    <div className="flex min-h-full flex-col">
      <AppBar view={view} />
      <div className={phone ? "flex flex-1 flex-col px-5 pt-6 pb-6" : "mx-auto flex w-full max-w-[560px] flex-1 flex-col px-8 pt-12 pb-8"}>
        <Eyebrow>{w.eyebrow}</Eyebrow>
        <div className="mt-1">
          <H>{w.title}</H>
        </div>
        <div className="mt-4 rounded-xl border border-line bg-paper px-3 py-3 font-mono text-[13px] text-ink">
          {w.lineBefore} <span className="inline-block rounded bg-clay-1/60 px-1 blur-[1.6px]">{w.unclearWord}</span>
          {w.lineAfter}
        </div>
        <SourceLine lines={[w.line]} className="mt-1.5" />
        <div role="radiogroup" aria-label={w.title} className="mt-4 flex flex-wrap gap-2">
          {w.choices.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              data-tap={c === w.unclearWord ? "pick-word" : undefined}
              aria-checked={picked === c}
              onClick={() => setPicked(c)}
              className={`inline-flex min-h-12 items-center gap-1.5 rounded-full border px-5 text-[16px] focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_var(--color-spectrum)] ${
                picked === c ? "border-clay bg-clay text-white" : "border-line bg-white text-shadow-grey"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        {picked === "Other" ? (
          <div className="mt-4 flex flex-col gap-1.5">
            <label htmlFor={otherId} className="text-[14px] font-semibold text-shadow-grey">
              {w.otherLabel}
            </label>
            <input
              id={otherId}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={w.otherPlaceholder}
              className="h-[52px] rounded-[14px] border-[1.5px] border-spectrum bg-white px-3.5 text-[16px] text-shadow-grey outline-none placeholder:text-smoky-rose/70 focus-visible:shadow-[0_0_0_3px_#E6E6FF]"
            />
          </div>
        ) : null}
        <p className="mt-3 text-[14.5px] leading-snug text-body">{w.microcopy}</p>
        {onConfirm && word && !matches ? (
          <p role="status" className="mt-4 rounded-xl border border-[#F0D9A8] bg-[#FFF6E5] px-3.5 py-3 text-[14.5px] leading-snug text-[#5C3D00]">
            {w.recordedOnly}
          </p>
        ) : null}
      </div>
      <ActionBar view={view}>
        <Button data-tap="confirm-word" onClick={onConfirm} disabled={!!onConfirm && !matches}>
          {onConfirm && !picked ? w.pickFirst : `${w.confirm}: ${picked === "Other" ? typed || "…" : picked}`}
        </Button>
      </ActionBar>
    </div>
  );
}

/** Named 3 ways, for the family (English). */
const familyMeds = {
  metformin: { key: "Metformin", for: "Medicine for blood sugar", name: "Metformin 500 mg", take: "500 mg with breakfast and with dinner" },
  amlodipine: { key: "Amlodipine", for: "Medicine for blood pressure", name: "Amlodipine 5 mg", take: "5 mg once a day," },
} as const;

/** Named 3 ways, for the family (English). Case 1 has two medicine cards. */
function familyNamed(c: MedicineCard) {
  const m = c.title.startsWith("Metformin") ? familyMeds.metformin : familyMeds.amlodipine;
  const l = pillLooks[m.key];
  return { m, named: { for: m.for, looks: l.en, name: m.name }, pill: { shape: l.shape, color: l.color } };
}

/** The family's version of a medicine card: English, with the time placeholder when the note didn't give one. */
function FamilyMedCard({ c }: { c: MedicineCard }) {
  const { m, named, pill } = familyNamed(c);
  const take = c.time_pending ? (
    <>
      {m.take} <Placeholder text={medCard.pending} who={medCard.pendingWho} why={medCard.pendingWhy} />
    </>
  ) : (
    <MealText text={m.take} />
  );
  return (
    <MedCard
      named={named}
      pill={pill}
      takeLabel="Take"
      take={take}
      changeLabel={c.change === "dose_changed" ? medCard.changed : medCard.same}
      changed={c.change === "dose_changed"}
      sources={c.sources}
      newBottle={medCard.newBottle}
      illustration={medCard.illustration}
    />
  );
}

/**
 * The result: plain English for the family, every sentence tied to its note line (both ways).
 * On the phone a source opens the Note tab at its line, and a line goes back to the sentences that
 * used it. `missing`: part of the page wasn't read, so anything citing those lines says so.
 */
export function SplitScreen({ view, lang, missing, onNext, chat: ask, pronoun = "she" }: { view: View; lang: Lang; missing?: boolean; onNext?: () => void; chat?: ChatProps; pronoun?: Pronoun }) {
  const phone = view === "phone";
  // The recorded text says "she"; it follows the pronoun picked in setup. Only the pronoun changes.
  const say = (s: string) => withPronoun(generic(s), pronoun);
  const tabs = ask ? [...split.tabs, chatCopy.tab] : split.tabs;
  // Desktop, in the app: three areas across the top, one at a time: read it, ask about it, then
  // what to check before sharing. Moving on to the translation check is its own button.
  const [desk, setDesk] = useState<"summary" | "ask" | "share">("summary");
  const [moreOpen, setMoreOpen] = useState(false);
  const out = outputs[lang];
  const [sel, setSel] = useState<{ row?: number; line?: number }>(onNext ? {} : { row: 0 });
  const [tab, setTab] = useState(0);
  const tabsId = useId();
  const noteRef = useRef<HTMLDivElement>(null);
  const lost = (n: number) => !!missing && missingLines.includes(n);
  const openLine = (i: number) => {
    setSel({ row: i });
    setTab(2);
    if (desk === "share") setDesk("summary");
  };
  const openSentences = (n: number) => {
    setSel({ line: n });
    if (out.family_summary.some((r) => r.sources.includes(n))) {
      setTab(0);
      setDesk("summary");
    }
  };
  // Bring the lit line into view inside the note's own scroll area (never scroll the page for it).
  useEffect(() => {
    const box = noteRef.current;
    const line = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (box && line) box.scrollTop = line.offsetTop - box.clientHeight / 3;
  }, [sel, tab, desk]);
  const lit = sel.row !== undefined ? out.family_summary[sel.row].sources : sel.line !== undefined ? [sel.line] : [];
  const rowLit = (i: number) => (sel.row === i) || (sel.line !== undefined && out.family_summary[i].sources.includes(sel.line));
  const meds = out.cards.filter((c): c is MedicineCard => c.type === "medicine");
  const urgent = out.cards.find((c) => c.type === "important_today" && c.sources.includes(16));

  // One box, grouped, each sentence ending in its inline source: "[11–12]", so a claim
  // is checked where it is read. Clicking the sentence
  // or its source lights the note lines; a note line lights every sentence that used it.
  // What changed, what to watch for and what's next show first; results and what was done today wait
  // behind one tap, so the page is never a wall of text. A source
  // that lights a folded row opens it.
  const allSecs = summarySections[lang];
  const shownSecs = allSecs.filter((s) => !FOLDED.includes(s.title));
  const foldSecs = allSecs.filter((s) => FOLDED.includes(s.title));
  const foldLit = foldSecs.some((s) => s.rows.some(rowLit));
  const sections = (secs: typeof allSecs, offset: number) => (
    <>
      {secs.map((sec, si) => (
        <section key={sec.title} className={si + offset ? "mt-4 border-t border-line pt-4" : ""}>
          <h3 className="flex items-center gap-2 text-[13px] font-semibold text-smoky-rose">
            {sec.title}
            {sec.tag ? <span className="inline-flex items-center rounded-md bg-spectrum px-2 py-0.5 text-[11.5px] leading-[1.3] font-bold text-white">{sec.tag}</span> : null}
          </h3>
          <ul className="mt-1.5 flex flex-col">
            {sec.rows.map((i) => {
              const r = out.family_summary[i];
              return (
                <li
                  key={i}
                  onClick={() => setSel({ row: i })}
                  className={`-mx-2 cursor-pointer rounded-lg px-2 py-1.5 text-[15.5px] leading-[1.55] text-shadow-grey transition-colors duration-150 ${rowLit(i) ? "bg-[#F1F1FF]" : "hover:bg-[#FAF6F3]"}`}
                >
                  {r.sources.some(lost) ? (
                    <>
                      <span className="font-semibold text-[#8A4B00]">{unreadable.notReadRow}</span>
                      {r.sources.some((n) => !lost(n)) ? (
                        <span>
                          {" "}
                          {unreadable.stillReadable}: &ldquo;{noteLines[r.sources.filter((n) => !lost(n)).at(-1)! - 1].text.trim()}&rdquo;
                        </span>
                      ) : null}
                    </>
                  ) : (
                    saysDose(r.text) ? <MealText text={say(r.text)} /> : say(r.text)
                  )}
                  <Cite lines={r.sources} active={rowLit(i)} tap={si + offset === 0 && i === 0 ? "cite" : undefined} onClick={() => openLine(i)} />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
  const summaryBody = (
    <>
      {sections(shownSecs, 0)}
      {foldSecs.length ? (
        <details data-more-summary="" open={moreOpen || foldLit} onToggle={(e) => setMoreOpen(e.currentTarget.open)} className="group mt-4 border-t border-line pt-3">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-[14.5px] font-medium text-shadow-grey focus-visible:shadow-[0_0_0_2px_var(--color-spectrum)] focus-visible:outline-none">
            {split.moreSummary(foldSecs.map((s) => s.title.toLowerCase()), foldSecs.reduce((n, s) => n + s.rows.length, 0))}
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="transition-transform duration-200 group-open:rotate-180">
              <path d="M3 5.5l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          {sections(foldSecs, shownSecs.length)}
        </details>
      ) : null}
    </>
  );
  const summary = <div className="rounded-[22px] border border-line bg-white px-5 py-4">{summaryBody}</div>;

  // Safety flags first; the rest wait behind one tap.
  const safety = out.flags.filter((f) => f.severity === "safety");
  const others = out.flags.filter((f) => f.severity !== "safety");
  const flags = (
    <div className="flex flex-col gap-2">
      <p className="text-[13px] font-semibold text-shadow-grey">{split.flagsTitle}</p>
      {safety.map((f) => (
        <FlagRow key={f.line + f.issue} severity={f.severity} label={split.safety} issue={say(f.issue)} line={f.line} />
      ))}
      {others.length ? (
        <details className="group rounded-2xl border border-line bg-white">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-[14.5px] font-medium text-shadow-grey">
            {split.moreFlags(others.length)}
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="transition-transform duration-200 group-open:rotate-180">
              <path d="M3 5.5l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <div className="flex flex-col gap-2 px-2 pb-2">
            {others.map((f) => (
              <FlagRow key={f.line + f.issue} severity={f.severity} label={split.question} issue={say(f.issue)} line={f.line} />
            ))}
          </div>
        </details>
      ) : null}
    </div>
  );

  const note = (
    <div
      ref={noteRef}
      role="group"
      aria-label={split.note}
      tabIndex={0}
      className={`relative overflow-y-auto rounded-2xl border border-line bg-paper px-2 py-2 font-mono text-[12px] leading-[1.5] text-ink focus-visible:shadow-[0_0_0_2px_var(--color-spectrum)] focus-visible:outline-none ${phone ? "max-h-[440px]" : onNext ? "min-h-0 flex-1 rounded-[22px]" : "max-h-[480px]"}`}
    >
      <p className="px-2 pb-2 font-sans text-[12.5px] text-smoky-rose">{split.noteHint}</p>
      {noteLines.map((l) =>
        l.text.trim() === "" ? (
          <div key={l.n} className="h-3" />
        ) : (
          <button
            key={l.n}
            type="button"
            onClick={() => openSentences(l.n)}
            data-tap={l.n === 11 ? "line" : undefined}
            data-line={l.n}
            aria-pressed={lit.includes(l.n)}
            className={`flex min-h-7 w-full items-start gap-2 rounded px-2 text-left focus-visible:outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--color-spectrum)] ${lit.includes(l.n) ? "bg-[#E6E6FF]" : "hover:bg-[#F1ECE4]"}`}
          >
            <span className="w-5 shrink-0 text-right text-smoky-rose">{l.n}</span>
            <span className="min-w-0 break-words whitespace-pre-wrap">{lost(l.n) ? <span className="rounded border border-dashed border-[#8A4B00]/60 px-1.5 text-[#8A4B00]">{unreadable.notRead}</span> : l.text}</span>
          </button>
        ),
      )}
    </div>
  );

  // Never gated: in the app the 911 card stays above the tabs.
  const call911 =
    urgent && urgent.type === "important_today" ? (
      <div data-page-911="">
        <EmergencyCard title={split.emergencyTitle} text={split.emergencyText} call={onNext ? emergency.call.en : undefined} />
      </div>
    ) : null;

  const cards = (
    <div data-show="tab-cards" className="flex flex-col gap-3">
      {onNext ? null : call911}
      {meds.map((c) => (
        <FamilyMedCard key={c.title} c={c} />
      ))}
    </div>
  );

  if (phone) {
    return (
      <div className="flex min-h-full flex-col">
        <AppBar view={view} />
        <div className="px-5 pt-3">
          <Eyebrow>{split.subtitle}</Eyebrow>
          <div className="mt-1">
            <H>{split.title}</H>
          </div>
          {onNext ? <div className="mt-4">{call911}</div> : null}
          <div role="tablist" aria-label={split.title} className={`mt-4 grid ${ask ? "grid-cols-4" : "grid-cols-3"} rounded-full border border-line bg-white p-1`}>
            {tabs.map((t, i) => (
              <button key={t} id={`${tabsId}-${i}`} role="tab" type="button" data-tap={i === 1 ? "tab-cards" : undefined} aria-controls={`${tabsId}-panel`} aria-selected={tab === i} onClick={() => setTab(i)} className={`h-12 rounded-full text-[14px] font-medium focus-visible:shadow-[0_0_0_3px_var(--color-spectrum)] focus-visible:outline-none ${tab === i ? "bg-shadow-grey text-white" : "text-shadow-grey"}`}>
                {t}
              </button>
            ))}
          </div>
        </div>
        <div id={`${tabsId}-panel`} role="tabpanel" aria-labelledby={`${tabsId}-${tab}`} className="flex flex-1 flex-col gap-4 px-5 pt-4 pb-6">
          {tab === 0 ? (
            <>
              {summary}
              {flags}
            </>
          ) : tab === 1 ? (
            cards
          ) : tab === 2 ? (
            note
          ) : ask ? (
            <AskPanel {...ask} missing={missing} pageCard={!!call911} />
          ) : null}
        </div>
        {onNext ? (
          <ActionBar view={view}>
            <Button data-tap="to-verify" onClick={onNext}>
              {split.next}
            </Button>
          </ActionBar>
        ) : null}
      </div>
    );
  }

  // In the app the desktop layout shares the window with the loved one's phone, so it's two columns.
  // The screen itself never scrolls: each area is its own box with its own scroll, so the summary can
  // stay on one part while the note or the chat stays on another. The 911 card and Next stay in view.
  if (onNext) {
    const box = "flex min-h-0 flex-col overflow-hidden rounded-[22px] border border-line bg-white";
    const boxHead = "flex-none border-b border-line px-5 py-2.5 text-[13px] font-semibold text-shadow-grey";
    const scroll = "min-h-0 flex-1 overflow-y-auto focus-visible:shadow-[inset_0_0_0_2px_var(--color-spectrum)] focus-visible:outline-none";
    const call911Row =
      urgent && urgent.type === "important_today" ? (
        <div data-page-911="">
          <EmergencyCard row title={split.emergencyTitle} text={split.emergencyText} call={emergency.call.en} />
        </div>
      ) : null;
    const keys = (ask ? (["summary", "ask", "share"] as const) : (["summary", "share"] as const)) as readonly ("summary" | "ask" | "share")[];
    return (
      <div className="flex h-full min-h-0 flex-col">
        <AppBar view={view} />
        <div className="flex min-h-0 flex-1 flex-col px-7 pt-5 pb-4">
          {/* Top row: what this is, and the three areas. */}
          <div className="flex flex-none items-end justify-between gap-6">
            <div className="min-w-0">
              <Eyebrow>{split.subtitle}</Eyebrow>
              <div className="mt-1">
                <H>{split.title}</H>
              </div>
            </div>
            <div role="tablist" aria-label={split.title} className="flex flex-none rounded-full border border-line bg-white p-1">
              {keys.map((k) => (
                <button
                  key={k}
                  id={`${tabsId}-d-${k}`}
                  role="tab"
                  type="button"
                  data-desk-tab={k}
                  data-tap={k === "share" ? "tab-cards" : undefined}
                  aria-controls={`${tabsId}-d-panel`}
                  aria-selected={desk === k}
                  onClick={() => setDesk(k)}
                  className={`h-12 rounded-full px-5 text-[14.5px] font-medium whitespace-nowrap focus-visible:shadow-[0_0_0_3px_var(--color-spectrum)] focus-visible:outline-none ${desk === k ? "bg-shadow-grey text-white" : "text-shadow-grey"}`}
                >
                  {split.deskTabs[k]}
                </button>
              ))}
            </div>
          </div>
          <div id={`${tabsId}-d-panel`} role="tabpanel" aria-labelledby={`${tabsId}-d-${desk}`} className="mt-4 grid min-h-0 flex-1 grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-5">
            {desk === "share" ? (
              <>
                <section aria-label={split.flagsTitle} className={`${box} bg-snow`}>
                  <div className={boxHead}>
                    {split.flagsTitle}
                    <p className="mt-0.5 text-[12.5px] font-normal text-body">{split.shareHint}</p>
                  </div>
                  <div data-scroll="" tabIndex={0} className={`${scroll} flex flex-col gap-2 p-3`}>
                    {safety.map((f) => (
                      <FlagRow key={f.line + f.issue} severity={f.severity} label={split.safety} issue={say(f.issue)} line={f.line} />
                    ))}
                    {others.map((f) => (
                      <FlagRow key={f.line + f.issue} severity={f.severity} label={split.question} issue={say(f.issue)} line={f.line} />
                    ))}
                  </div>
                </section>
                <section aria-label={split.forBa} className={box}>
                  <h3 className={boxHead}>{split.forBa}</h3>
                  <div data-scroll="" tabIndex={0} className={`${scroll} p-4`}>
                    {cards}
                  </div>
                </section>
              </>
            ) : (
              <>
                {desk === "ask" && ask ? (
                  <div data-scroll="" tabIndex={0} className={`${box} ${scroll} block p-4`}>
                    <AskPanel {...ask} missing={missing} pageCard={!!call911} />
                  </div>
                ) : (
                  <section aria-label={split.forFamily} className={box}>
                    <h3 className={boxHead}>{split.forFamily}</h3>
                    <div data-scroll="" tabIndex={0} className={`${scroll} px-5 py-4`}>
                      {summaryBody}
                    </div>
                  </section>
                )}
                {/* The note stays beside the summary and the chat, so a source is always one look away. */}
                <div className="flex min-h-0 flex-col">{note}</div>
              </>
            )}
          </div>
        </div>
        {/* The 911 card (never gated, in view on every tab) and the way on. */}
        <ActionBar view={view} lead={call911Row}>
          <Button data-tap="to-verify" onClick={onNext}>
            {split.next}
          </Button>
        </ActionBar>
      </div>
    );
  }

  return (
    <div className="flex min-h-full flex-col">
      <AppBar view={view} />
      <div className="grid flex-1 grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)] gap-6 px-8 pt-6 pb-10">
        <section aria-label={split.note} className="min-w-0">
          <p className="mb-2 text-[13px] font-semibold text-shadow-grey">{split.note}</p>
          {note}
        </section>
        <section aria-label={split.forFamily} className="min-w-0">
          <Eyebrow>{split.subtitle}</Eyebrow>
          <div className="mt-1 mb-4">
            <H>{split.title}</H>
          </div>
          {summary}
        </section>
        <section aria-label={split.flagsTitle} className="flex min-w-0 flex-col gap-4">
          {cards}
          {flags}
        </section>
      </div>
    </div>
  );
}

/** Summary sections that wait behind one tap: good news and what's already done. */
const FOLDED = ["Results", "Done today"];

/* ---------- Verify ---------- */

/** You hear the clip your loved one will hear, in the words you picked. */
function HearMetformin({ src }: { src: string }) {
  const { ref, playing, toggle } = useClip(src);
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
      <audio ref={ref} src={src} preload="none" />
      <Button data-tap="hear-card" variant="secondary" aria-pressed={playing} onClick={toggle}>
        <PlayIcon playing={playing} />
        {playing ? verify.hearStop : verify.hear}
      </Button>
      <span className="text-[13.5px] text-smoky-rose">{verify.hearHint}</span>
    </div>
  );
}

/**
 * The review: each line of the card beside what the other AI read it back as. It says what can be changed and
 * where; everything that isn't part of the decision waits under one tap. `plainer`: which words you picked
 * for the tricky term (null until you pick).
 */
export function VerifyScreen({ view, lang, plainer, onPlainer, onNext }: { view: View; lang: Lang; plainer?: boolean | null; onPlainer?: (v: boolean) => void; onNext?: () => void }) {
  const phone = view === "phone";
  // The line that needs you comes first.
  const rows = [...backTranslation[lang]].sort((a, b) => Number(b.confidence === "low") - Number(a.confidence === "low"));
  const pick = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState<boolean | null>(null);
  const choice = onPlainer ? plainer : own;
  const choose = onPlainer ?? setOwn;
  const useFallback = choice === true;
  const tricky = rows.some((r) => r.confidence === "low");
  const waiting = rows.some((r) => r.confidence === "low" && r.fallback) && choice == null;
  const chips = [medline.metformin, medline.a1c, medline.lowSugar];
  return (
    <div className="flex min-h-full flex-col">
      <AppBar view={view} />
      <div className={phone ? "flex flex-1 flex-col px-5 pt-4 pb-5" : "mx-auto flex w-full max-w-[860px] flex-1 flex-col px-8 pt-7 pb-6"}>
        <Eyebrow>{verify.eyebrow} · Metformin</Eyebrow>
        <div className="mt-1">
          <H>{verify.title}</H>
        </div>
        <p className="mt-2 text-[15.5px] leading-relaxed text-body">{verify.body}</p>
        <p data-can-change="" className="mt-2 text-[15.5px] leading-snug text-shadow-grey">
          <b className="font-semibold">{verify.change.label}</b> {tricky ? verify.change.tricky : verify.change.none}
        </p>
        <ol className="mt-4 flex flex-col gap-3">
          {rows.map((r) => (
            <li key={r.label} className={`rounded-2xl border bg-white ${r.confidence === "low" ? "border-[#F0D3B0]" : "border-line"}`}>
              <div className={`grid gap-3 px-4 py-3.5 ${phone ? "" : "grid-cols-2 gap-6"}`}>
                <div lang={lang}>
                  <p className="text-[12px] font-medium text-smoky-rose">{verify.original[lang]}</p>
                  <p className="mt-0.5 text-[16px] leading-snug text-shadow-grey">
                    <b className="font-semibold">{r.label}:</b> <MealText text={r.confidence === "low" && useFallback && r.fallback ? r.fallback : r.original} />
                  </p>
                </div>
                <div>
                  <p className="text-[12px] font-medium text-smoky-rose">{verify.backBy[lang]}</p>
                  <p className="mt-0.5 text-[16px] leading-snug text-shadow-grey">
                    <MealText text={r.confidence === "low" && useFallback && r.fallbackBack ? r.fallbackBack : r.back} />
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-2.5">
                <Confidence level={r.confidence === "low" && useFallback ? "high" : r.confidence} label={r.confidence === "low" && !useFallback ? verify.low : verify.high} />
                {r.confidence === "low" && r.note && !useFallback ? <span className="text-[13.5px] text-body">{r.note}</span> : null}
              </div>
              {r.confidence === "low" && r.fallback ? (
                <div ref={pick} className="flex flex-wrap gap-2 px-4 pb-3.5">
                  <Button data-tap="plainer" variant={choice === false ? "secondary" : "primary"} aria-pressed={choice === true} onClick={() => choose(true)}>
                    {verify.useFallback}
                  </Button>
                  <Button variant={choice === false ? "primary" : "secondary"} aria-pressed={choice === false} onClick={() => choose(false)}>
                    {verify.keep}
                  </Button>
                </div>
              ) : null}
              {/* Interpreter handoff: keeping a weak line holds that line only. */}
              {r.confidence === "low" && r.fallback && choice === false ? (
                <div data-handoff="" role="status" className="mx-4 mb-3.5 rounded-xl border border-dashed border-spectrum/60 bg-[#F4F4FF] px-3.5 py-2.5">
                  <p className="text-[13px] font-semibold text-spectrum">{handoff.held}</p>
                  <p className="mt-0.5 text-[15px] leading-snug text-shadow-grey">{handoff.text}</p>
                  <p className="mt-0.5 text-[13.5px] text-body">{handoff.added}</p>
                </div>
              ) : null}
            </li>
          ))}
        </ol>
        <HearMetformin key={String(choice)} src={audioFor(lang, tricky && !useFallback ? "metformin-original" : "metformin")} />
        <details data-more-review="" className="group mt-4 border-t border-line pt-1">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-[14.5px] font-medium text-shadow-grey focus-visible:shadow-[0_0_0_2px_var(--color-spectrum)] focus-visible:outline-none">
            {verify.more}
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="transition-transform duration-200 group-open:rotate-180">
              <path d="M3 5.5l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          {tricky ? null : (
            <div data-handoff-example="" className="mb-3 rounded-xl border border-dashed border-line bg-white px-3.5 py-2.5">
              <p className="text-[12px] font-semibold text-smoky-rose">{handoff.exampleTag}</p>
              <p className="mt-0.5 text-[14px] leading-snug text-body">{handoff.example}</p>
            </div>
          )}
          <p className="text-[13px] font-semibold text-shadow-grey">{verify.sources}</p>
          <div className="mt-2 flex flex-wrap gap-2 pb-2">
            {chips.map((c) => (
              <SourceChip key={c.href} label={c.label} href={c.href} />
            ))}
          </div>
        </details>
      </div>
      {onNext ? (
        <ActionBar view={view}>
          {/* Before you pick, it takes you to the choice instead of sitting there switched off. */}
          <Button
            data-tap="to-approve"
            variant={waiting ? "secondary" : "primary"}
            onClick={() => {
              if (!waiting) return onNext();
              pick.current?.scrollIntoView({ block: "center" });
              pick.current?.querySelector("button")?.focus({ preventScroll: true });
            }}
          >
            {waiting ? verify.pickFirst : verify.next}
          </Button>
        </ActionBar>
      ) : null}
    </div>
  );
}

/* ---------- Approval ---------- */

/** Seconds left until `endsAt`, ticking. */
export function Countdown({ endsAt }: { endsAt: number }) {
  const [left, setLeft] = useState(() => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))), 200);
    return () => clearInterval(t);
  }, [endsAt]);
  return (
    <div role="timer" className="text-[15.5px] leading-snug text-body">
      {approve.undoBody(left)}
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div className="h-full origin-left bg-clay transition-transform duration-200 ease-linear motion-reduce:transition-none" style={{ transform: `scaleX(${left / approve.seconds})` }} />
      </div>
    </div>
  );
}

/** Beside the approve button, so nobody shares without seeing what stays behind. */
export function HeldNote({ items }: { items: string[] }) {
  return (
    <p data-held-note="" className="text-[14px] leading-snug text-spectrum">
      <b className="font-semibold">{approve.notShared}</b> {items.join(", ")}
    </p>
  );
}

/** What gets shared, what stays held, then a 10 second undo before anything reaches the loved one. */
export function ApproveScreen({
  view,
  missing,
  held,
  time,
  onTime,
  share,
  endsAt,
  onApprove,
  onUndo,
  onSeeTheirs,
  after,
}: {
  view: View;
  missing: boolean;
  /** The weak line kept as is: held for an interpreter. */
  held?: boolean;
  /** The held amlodipine card's time, once a caregiver sets it (only before approving). */
  time?: TimeSlot | null;
  onTime?: (t: TimeSlot) => void;
  share: "idle" | "undo" | "shared";
  endsAt: number;
  onApprove: () => void;
  onUndo: () => void;
  onSeeTheirs?: () => void;
  /** Once shared: the family update's exact text and the questions for the next visit. */
  after?: { update: string; questions: Question[]; questionsText: string; teach: Partial<Record<TeachId, TeachResult>> };
}) {
  const phone = view === "phone";
  const ready = [
    approve.items.metformin,
    ...(time ? [approve.time.item(TIME_WORDS.en[time])] : []),
    approve.items.lowSugar,
    approve.items.emergency,
    ...(missing ? [] : [approve.items.flu]),
  ];
  const canSet = share === "idle" && !!onTime;
  const done = share === "shared" && after;
  const main = (
    <>
      <Eyebrow>{approve.eyebrow}</Eyebrow>
      <div className="mt-1">
        <H>{share === "shared" ? approve.sharedTitle : share === "undo" ? approve.undoTitle : approve.title}</H>
      </div>
      {/* The undo sits right under the title: it must never be below the fold. */}
      {share === "undo" ? (
        <div className="mt-3 flex flex-col gap-3">
          <Countdown endsAt={endsAt} />
          <Button variant="secondary" className="w-full" onClick={onUndo}>
            {approve.undo}
          </Button>
        </div>
      ) : (
        <p className="mt-2 text-[15.5px] leading-relaxed text-body">{share === "shared" ? approve.sharedBody : approve.body}</p>
      )}
      <section className="mt-4 rounded-2xl border border-line bg-white px-4 py-3">
        <h3 className="text-[13px] font-semibold text-smoky-rose">{approve.ready}</h3>
        <ul>
          {ready.map((r) => (
            <li key={r} className="flex items-center gap-2.5 py-1.5 text-[15.5px] text-shadow-grey">
              <svg width="16" height="16" viewBox="0 0 14 14" aria-hidden="true" className="flex-none text-clay">
                <path d="M3 7.4l2.6 2.6L11 4.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {r}
            </li>
          ))}
        </ul>
      </section>
      {time && !canSet ? null : (
        <section data-held="" className="mt-3 rounded-2xl border border-dashed border-spectrum/60 bg-[#F4F4FF] px-4 py-3">
          <h3 className="text-[13px] font-semibold text-spectrum">{time ? approve.time.ask : approve.held}</h3>
          {time ? null : (
            <>
              <p className="mt-1 text-[15.5px] text-shadow-grey">
                {approve.items.amlodipine} · {medCard.pending}
              </p>
              <p className="mt-0.5 text-[14px] leading-snug text-body">{approve.heldWhy}</p>
            </>
          )}
          {canSet ? (
            <fieldset data-set-time="" className="mt-2.5">
              <legend className="text-[14.5px] font-semibold text-shadow-grey">{time ? approve.items.amlodipine : approve.time.ask}</legend>
              <p className="text-[13.5px] leading-snug text-body">{approve.time.hint}</p>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    data-time={slot}
                    data-tap={slot === "evening" ? "set-time" : undefined}
                    aria-pressed={time === slot}
                    onClick={() => onTime(slot)}
                    className={`min-h-12 rounded-xl border-[1.5px] px-2 text-[15px] font-medium focus-visible:shadow-[0_0_0_3px_var(--color-spectrum)] focus-visible:outline-none ${time === slot ? "border-spectrum bg-spectrum text-white" : "border-line bg-white text-shadow-grey hover:border-spectrum"}`}
                  >
                    {approve.time.labels[slot]}
                  </button>
                ))}
              </div>
              {time ? (
                <p role="status" className="mt-2 text-[13.5px] leading-snug text-spectrum">
                  {approve.time.set(TIME_WORDS.en[time])} {approve.time.fixed}
                </p>
              ) : null}
            </fieldset>
          ) : null}
        </section>
      )}
      {held ? (
        <section className="mt-3 rounded-2xl border border-dashed border-spectrum/60 bg-[#F4F4FF] px-4 py-3">
          <h3 className="text-[13px] font-semibold text-spectrum">{approve.held}</h3>
          <div data-held-line="" className="mt-1">
            <p className="text-[15.5px] text-shadow-grey">{handoff.approve(approve.items.metformin)}</p>
            <p className="mt-0.5 text-[14px] leading-snug text-body">{handoff.approveWhy}</p>
          </div>
        </section>
      ) : null}
      {done ? (
        <section data-teach-yours="" aria-live="polite" className="mt-3 rounded-2xl border border-line bg-white px-4 py-3">
          <h3 className="text-[13px] font-semibold text-smoky-rose">{teachYours.title}</h3>
          <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[15px] leading-snug">
            {(["medicine", "warning"] as const).map((k) => (
              <div key={k} className="contents">
                <dt className="font-medium text-shadow-grey">{k === "medicine" ? "Medicines" : "Warnings"}</dt>
                <dd data-teach-result={k} className="text-body">{after.teach[k] ? teachYours.result[after.teach[k]] : teachYours.waiting}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-1.5 text-[13px] leading-snug text-smoky-rose">{teachYours.body}</p>
        </section>
      ) : null}
    </>
  );
  const bar =
    share === "idle" ? (
      <ActionBar view={view} lead={time && !held ? undefined : <HeldNote items={[...(time ? [] : [approve.items.amlodipine]), ...(held ? [handoff.approve(approve.items.metformin)] : [])]} />}>
        <Button data-tap="approve" onClick={onApprove}>
          {approve.button(ready.length)}
        </Button>
      </ActionBar>
    ) : share === "shared" && onSeeTheirs ? (
      <ActionBar view={view}>
        <Button onClick={onSeeTheirs}>{approve.seeTheirs}</Button>
      </ActionBar>
    ) : null;
  // Once shared, on desktop: what was shared and the questions on the left, the family update in its own box.
  if (done && !phone)
    return (
      <div className="flex h-full min-h-0 flex-col">
        <AppBar view={view} />
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6 px-7 pt-6 pb-6">
          <div data-scroll="" tabIndex={0} className="flex min-h-0 flex-col overflow-y-auto pr-1 focus-visible:shadow-[inset_0_0_0_2px_var(--color-spectrum)] focus-visible:outline-none">
            {main}
            <div className="mt-5">
              <QuestionsBox questions={after.questions} text={after.questionsText} />
            </div>
          </div>
          <UpdateBox text={after.update} fill="min-h-0" />
        </div>
      </div>
    );
  return (
    <div className="flex min-h-full flex-col">
      <AppBar view={view} />
      <div className={phone ? "flex flex-1 flex-col px-5 pt-6 pb-6" : "mx-auto flex w-full max-w-[560px] flex-1 flex-col px-8 pt-8 pb-8"}>
        {main}
        {done ? (
          <div className="mt-5 flex flex-col gap-4">
            <UpdateBox text={after.update} />
            <QuestionsBox questions={after.questions} text={after.questionsText} />
          </div>
        ) : null}
      </div>
      {bar}
    </div>
  );
}
