"use client";

// The designs board (/designs): every screen and component for Week 3, before the app is built.
// The switches at the top are the real ones the app will use; they drive every frame below.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MarkSvg } from "@/components/ui/Mark";
import { ba as baCopy, board, demoLabel, medCard, progress, split, verify } from "@/content/app";
import { medline, pillLooks, type Lang } from "@/content/demo/case1";
import { Artboard, DesktopFrame, PhoneFrame } from "@/components/app/Frames";
import { MedCard, Pill } from "@/components/app/MedCard";
import { TalkingMark, type Mood } from "@/components/app/TalkingMark";
import { BaHelloScreen, BaImportantScreen, BaMedicineScreen } from "@/components/app/screens/Ba";
import { ProgressScreen, ScopeScreen, SplitScreen, UnreadableScreen, UploadScreen, VerifyScreen, WordCheckScreen, type View } from "@/components/app/screens/Family";
import { Button, Confidence, DemoLabel, EmergencyCard, FlagRow, Placeholder, Segmented, SourceChip, SourceLine, Step, TranslationLabel } from "@/components/app/ui";

type Perspective = "family" | "ba";

/** Remembered for the session, like the app's switches will be. */
function useSessionState<T extends string>(key: string, initial: T) {
  const [v, setV] = useState<T>(initial);
  useEffect(() => {
    const s = sessionStorage.getItem(key) as T | null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once after hydration
    if (s) setV(s);
  }, [key]);
  const set = (x: T) => {
    setV(x);
    sessionStorage.setItem(key, x);
  };
  return [v, set] as const;
}

function Frame({ view, children }: { view: View; children: ReactNode }) {
  return view === "phone" ? <PhoneFrame>{children}</PhoneFrame> : <DesktopFrame>{children}</DesktopFrame>;
}

function Section({ id, title, sub, children }: { id: string; title: string; sub?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-28 border-t border-line px-10 pt-12 pb-16">
      <h2 id={`${id}-h`} className="font-display text-[28px] tracking-[-0.02em] text-shadow-grey">
        {title}
      </h2>
      {sub ? <p className="mt-1 max-w-[720px] text-[15px] leading-relaxed text-body">{sub}</p> : null}
      <div className="mt-8">{children}</div>
    </section>
  );
}

function Specimen({ title, note, children, wide }: { title: string; note?: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`flex flex-col gap-3 rounded-[22px] border border-line bg-white p-5 ${wide ? "col-span-2" : ""}`}>
      <div>
        <p className="text-[14px] font-semibold text-shadow-grey">{title}</p>
        {note ? <p className="mt-0.5 text-[13px] leading-snug text-body">{note}</p> : null}
      </div>
      <div className="flex flex-1 flex-col justify-center gap-3 rounded-2xl bg-snow p-4">{children}</div>
    </div>
  );
}

/* ---------- Screens ---------- */

function Screens({ view, perspective, lang }: { view: View; perspective: Perspective; lang: Lang }) {
  const row = view === "phone" ? "flex flex-wrap gap-x-10 gap-y-14" : "flex flex-col gap-14";
  if (perspective === "ba") {
    return (
      <div className={row}>
        <Artboard id="B1" title="Hello" note="What changed, in one breath. Listen plays the voice; the mouth follows it. Audio is the old demo clip until checkpoint 3.">
          <Frame view={view}>
            <BaHelloScreen view={view} lang={lang} />
          </Frame>
        </Artboard>
        <Artboard id="B2" title="The changed medicine" note="Named 3 ways, with the plainer wording a caregiver picked in beat 3. No time-pending card ever reaches your loved one.">
          <Frame view={view}>
            <BaMedicineScreen view={view} lang={lang} />
          </Frame>
        </Artboard>
        <Artboard id="B3" title="Important today" note="Low sugar steps, and the 911 card: static, red, icon plus words.">
          <Frame view={view}>
            <BaImportantScreen view={view} lang={lang} />
          </Frame>
        </Artboard>
      </div>
    );
  }
  return (
    <div className={row}>
      <Artboard id="1a" title="Orient · Scope" note="Explains and translates, never diagnoses. Demo label always on.">
        <Frame view={view}>
          <ScopeScreen view={view} />
        </Frame>
      </Artboard>
      <Artboard id="1b" title="Orient · Upload" note="Empty slot plus the reading state; the demo note is one tap.">
        <Frame view={view}>
          <UploadScreen view={view} />
        </Frame>
      </Artboard>
      <Artboard id="1c" title="Orient · Part of the page missing" note="The run stops. Bridge never fills in lines it can't see.">
        <Frame view={view}>
          <UnreadableScreen view={view} />
        </Frame>
      </Artboard>
      <Artboard id="2a" title="Ask · Progress (replay)" note="A replay of the recorded run, labelled as one. No skip. Never a fake delay.">
        <Frame view={view}>
          <ProgressScreen view={view} lang={lang} />
        </Frame>
      </Artboard>
      <Artboard id="2a-route" title="Ask · A word needs you" note="Mid-run, the screen hands you to the word check. The rest keeps going.">
        <Frame view={view}>
          <ProgressScreen view={view} lang={lang} needsYou />
        </Frame>
      </Artboard>
      <Artboard id="2a-fail" title="Ask · A step failed" note="Text plus a next step. The note is kept.">
        <Frame view={view}>
          <ProgressScreen view={view} lang={lang} failed />
        </Frame>
      </Artboard>
      <Artboard id="2b" title="Ask · Check one word" note="Line 17, the planted unclear word. The run waits for you. Other opens a text field.">
        <Frame view={view}>
          <WordCheckScreen view={view} />
        </Frame>
      </Artboard>
      <Artboard id="2c" title="Ask · Summary, linked to the note" note="Tap a source line to light its note lines; tap a note line to light every sentence that used it. Desktop shows all three at once.">
        <Frame view={view}>
          <SplitScreen view={view} lang={lang} />
        </Frame>
      </Artboard>
      <Artboard id="3a" title="Verify · What does this say?" note="Line-by-line back-translation by the other model. The tricky term offers plainer words.">
        <Frame view={view}>
          <VerifyScreen view={view} lang={lang} />
        </Frame>
      </Artboard>
    </div>
  );
}

/* ---------- Components ---------- */

function Components({ lang }: { lang: Lang }) {
  const [v, setV] = useState<View>("phone");
  const [p, setP] = useState<Perspective>("family");
  const t = baCopy[lang];
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-5">
      <Specimen title="Buttons" note="48px for the family, 64px on the loved one's screen. Clay is the only fill.">
        <div className="flex flex-wrap gap-2">
          <Button>Start the demo</Button>
          <Button variant="secondary">Try your own note</Button>
          <Button variant="quiet">Skip</Button>
        </div>
        <Button variant="ba" className="w-full">
          {t.listen}
        </Button>
      </Specimen>
      <Specimen title="View and perspective switches" note="Labelled, keyboard reachable (arrow keys), remembered for the session.">
        <Segmented label={board.view.label} options={board.view.options as { value: View; label: string }[]} value={v} onChange={setV} />
        <Segmented label={board.perspective.label} options={board.perspective.options as { value: Perspective; label: string }[]} value={p} onChange={setP} />
      </Specimen>
      <Specimen title="Source line" note="Ubuntu Sans Mono, on every claim. Tappable where the note is on screen.">
        <SourceLine lines={[11, 12]} />
        <SourceLine lines={[11, 12, 29, 37]} onClick={() => {}} />
        <SourceLine lines={[7]} onClick={() => {}} active />
      </Specimen>
      <Specimen title="MedlinePlus source chips" note="Real pages, open in a new tab. Links checked before shipping.">
        <div className="flex flex-wrap gap-2">
          <SourceChip label={medline.metformin.label} href={medline.metformin.href} />
          <SourceChip label={medline.a1c.label} href={medline.a1c.href} />
        </div>
      </Specimen>
      <Specimen title="Confidence flags" note="On back-translated lines. Low says why and offers plainer words.">
        <div className="flex flex-wrap gap-2">
          <Confidence level="high" label={verify.high} />
          <Confidence level="low" label={verify.low} />
        </div>
      </Specimen>
      <Specimen title="Placeholder (not from the note)" note="Dashed, faint blue, and says who fills it in. Never reads as a fact.">
        <p className="text-[15.5px] text-shadow-grey">
          <b className="font-semibold">Take:</b> 5 mg once a day, <Placeholder text={medCard.pending} who={medCard.pendingWho} why={medCard.pendingWhy} />
        </p>
        <p lang="es" className="text-[15.5px] text-shadow-grey">
          <b className="font-semibold">Tome:</b> 5 mg, <Placeholder text="1 vez al día" who={medCard.pendingWho} />
        </p>
      </Specimen>
      <Specimen title="Flags for the family" note="Check first (safety) or Ask the clinic. Always with the line.">
        <FlagRow severity="safety" label={split.safety} line={13} issue="Lisinopril 10 mg is on the medicine list but the plan doesn't mention it. Ask whether your loved one still takes it." />
        <FlagRow severity="other" label={split.question} line={5} issue="Fatigue for 2 weeks is mentioned but the plan doesn't address it." />
      </Specimen>
      <Specimen title="Progress steps" note="Done, in progress, waiting, failed. Each has a text state for screen readers.">
        <ol className="divide-y divide-line rounded-2xl border border-line bg-white px-4">
          <Step label={progress.steps[0].label} detail={progress.steps[0].detail} state="done" />
          <Step label={progress.steps[1].label} state="active" />
          <Step label={progress.steps[2].label} state="waiting" />
          <Step label={progress.steps[3].label} state="failed" />
        </ol>
      </Specimen>
      <Specimen title="Labels" note="Demo label on every family screen. Translation label on every one of the loved one's screens, in their language.">
        <DemoLabel text={demoLabel} />
        <TranslationLabel text={baCopy.vi.translated} lang="vi" />
        <TranslationLabel text={baCopy.es.translated} lang="es" />
      </Specimen>
      <Specimen title="911 card" note="Never gated, never animated. Red #C62828 only here, always with the icon and words.">
        <EmergencyCard title="Call 911 for:" text="chest pain, trouble breathing, or fainting." />
      </Specimen>
      <Specimen title="Illustrated pills" note="Synthetic examples, never a real pill's look. Labelled wherever they appear.">
        <div className="flex items-end justify-around">
          <div className="flex flex-col items-center gap-2">
            <Pill shape="oval" size={84} />
            <span className="text-[12.5px] text-smoky-rose">{pillLooks.Metformin.en}</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Pill shape="round" size={60} />
            <span className="text-[12.5px] text-smoky-rose">{pillLooks.Amlodipine.en}</span>
          </div>
        </div>
      </Specimen>
      <Specimen wide title="Medication card, named 3 ways" note="What it's for · what it looks like · its name. Family version (left) and the loved one's version (right, bigger, their language).">
        <div className="grid grid-cols-2 gap-4">
          <MedCard
            named={{ for: "Medicine for blood sugar", looks: pillLooks.Metformin.en, name: "Metformin 500 mg" }}
            pill={{ shape: "oval", color: "#FFFFFF" }}
            takeLabel="Take"
            take="500 mg with breakfast and with dinner"
            changeLabel={medCard.changed}
            changed
            sources={[11, 12, 37]}
            newBottle={medCard.newBottle}
            illustration={medCard.illustration}
          />
          <MedCard
            size="ba"
            lang={lang}
            named={{ for: lang === "vi" ? "Thuốc giúp giảm đường trong máu" : "Medicina para el azúcar en la sangre", looks: pillLooks.Metformin[lang], name: lang === "vi" ? "Metformin 500 mg" : "Metformina 500 mg" }}
            pill={{ shape: "oval", color: "#FFFFFF" }}
            takeLabel={t.take}
            take={lang === "vi" ? "1 viên (500 mg), sáng và tối cùng bữa ăn" : "500 mg, con el desayuno y con la cena"}
            changeLabel={t.changed}
            changed
            newBottle={t.newBottle}
            illustration={t.illustration}
          />
        </div>
      </Specimen>
    </div>
  );
}

/* ---------- Talking logo ---------- */

const MOODS: { mood: Mood; title: string; note: string }[] = [
  { mood: "rest", title: "Rest", note: "The exact mark. Every mood returns here." },
  { mood: "smile", title: "Smile", note: "Plays once, then settles." },
  { mood: "thinking", title: "Thinking", note: "Only while really waiting." },
  { mood: "speaking", title: "Speaking", note: "Voice or text rhythm." },
  { mood: "warning", title: "Heads up", note: "Blue: the chat needs your input." },
];

function MoodDemo({ mood, title, note, lang }: { mood: Mood; title: string; note: string; lang: Lang }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [el, setEl] = useState<HTMLAudioElement | null>(null);
  const [run, setRun] = useState(0);
  useEffect(() => setEl(audio.current), []);
  const src = lang === "vi" ? "/audio/vi-metformin-evening.mp3" : "/audio/es-metformin-evening.mp3";
  return (
    <div className="flex flex-col gap-3 rounded-[22px] border border-line bg-white p-5">
      <div className="flex h-[160px] items-center justify-center rounded-2xl bg-tint">
        <TalkingMark key={run} mood={mood} audio={mood === "speaking" ? el : null} size={120} label={`Bridge, ${title.toLowerCase()}`} />
      </div>
      <div>
        <p className="text-[15px] font-semibold text-shadow-grey">{title}</p>
        <p className="text-[13px] leading-snug text-body">{note}</p>
      </div>
      {mood === "speaking" ? <audio ref={audio} src={src} preload="none" /> : null}
      <Button
        variant="secondary"
        onClick={() => {
          if (mood === "speaking" && audio.current) {
            const a = audio.current;
            if (a.paused) void a.play();
            else a.pause();
          }
          setRun((r) => r + 1);
        }}
      >
        {mood === "speaking" ? "Play the voice" : "Replay"}
      </Button>
    </div>
  );
}

function TalkingLogo({ lang }: { lang: Lang }) {
  return (
    <div className="flex flex-col gap-5">
      <p className="text-[14px] text-body">The full review lives on the Claude Design canvas. This is the coded version, for checking motion in the app.</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4">
        {MOODS.map((m) => (
          <MoodDemo key={m.mood} {...m} lang={lang} />
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-10 rounded-[22px] border border-line bg-white p-6">
        <div className="flex flex-col items-center gap-2">
          <MarkSvg className="h-[70px] w-auto" />
          <span className="text-[12.5px] text-smoky-rose">At rest: the exact mark</span>
        </div>
        {[24, 48, 96].map((s) => (
          <div key={s} className="flex flex-col items-center gap-2">
            <TalkingMark mood="speaking" size={s} />
            <span className="text-[12.5px] text-smoky-rose">{s} px, speaking</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Board ---------- */

export function Board() {
  const [view, setView] = useSessionState<View>("bridge-view", "phone");
  const [perspective, setPerspective] = useSessionState<Perspective>("bridge-perspective", "family");
  const [lang, setLang] = useSessionState<Lang>("bridge-lang", "vi");
  return (
    <div className="min-h-screen bg-[#F8F4F1]">
      <header className="sticky top-0 z-20 border-b border-line bg-snow/95 px-10 py-4 backdrop-blur">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <div className="flex items-center gap-3">
            <MarkSvg className="h-7 w-auto" />
            <div>
              <h1 className="font-display text-[19px] text-shadow-grey">{board.title}</h1>
              <p className="text-[12.5px] text-smoky-rose">{board.sub}</p>
            </div>
          </div>
          <nav aria-label="Board sections" className="flex gap-1">
            {board.sections.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="flex h-12 items-center rounded-full px-3 text-[14px] font-medium text-clay hover:bg-tint">
                {s.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex flex-wrap gap-x-5 gap-y-2">
            <Segmented label={board.view.label} options={board.view.options as { value: View; label: string }[]} value={view} onChange={setView} />
            <Segmented label={board.perspective.label} options={board.perspective.options as { value: Perspective; label: string }[]} value={perspective} onChange={setPerspective} />
            <Segmented label={board.language.label} options={board.language.options as { value: Lang; label: string }[]} value={lang} onChange={setLang} />
          </div>
        </div>
      </header>
      <p className="mx-10 mt-6 max-w-[900px] rounded-xl border border-dashed border-smoky-rose/40 px-4 py-2.5 text-[13.5px] leading-snug text-body">{board.draftNote}</p>
      <Section id="screens" title={perspective === "family" ? "Screens · the family" : "Screens · Loved one"} sub={perspective === "family" ? "Beats 1 to 3 for you and a caregiver. The language switch changes the loved one's version inside them." : `The loved one's side, in ${lang === "vi" ? "Vietnamese" : "Spanish"}. Short, Messenger-like, their name, 64px buttons, Hanken only.`}>
        <Screens view={view} perspective={perspective} lang={lang} />
      </Section>
      <Section id="components" title="Components" sub="The pieces the screens are made of. The component sheet for Figma comes from here.">
        <Components lang={lang} />
      </Section>
      <Section id="talking-logo" title="Talking logo" sub="Bridge's chat avatar. The mark's top and bottom halves open like a mouth while Bridge speaks. With a voice playing, the mouth follows its real loudness.">
        <TalkingLogo lang={lang} />
      </Section>
    </div>
  );
}
