"use client";

// Bà's screens: short, familiar (Messenger-like), her name, never rushed, no auto-advance.
// Hanken only (never Sora). 64px buttons. The translation label is always on screen, in her language.
// In Week 3 nothing reaches Bà without Kevin's approval, so these frames carry a family-facing
// "Preview" label. Case 1 only.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ba as baCopy, emergency } from "@/content/app";
import { backTranslation, outputs, pillLooks, type Lang, type MedicineCard } from "@/content/demo/case1";
import { MedCard } from "../MedCard";
import { TalkingMark, type Mood } from "../TalkingMark";
import { Button, EmergencyCard, PlayIcon, TranslationLabel } from "../ui";
import type { View } from "./Family";

// Recorded by evals/scripts/demo_audio_case1.py. A changed card needs a new clip.
export const audioFor = (lang: Lang, card: "metformin" | "metformin-original" | "important" | "flu") => `/audio/${lang}-${card}.mp3`;

export function PreviewTag({ text }: { text: string }) {
  return (
    <p lang="en" className="mx-auto w-fit rounded-full border border-dashed border-smoky-rose/50 px-3 py-1 text-[12px] font-medium text-smoky-rose">
      {text}
    </p>
  );
}

/** Messenger-like header: Bridge's face, big and calm. */
export function ChatHead({ speaking, audio, mood = "rest" }: { speaking: boolean; audio: HTMLAudioElement | null; mood?: Mood }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-14 items-center justify-center rounded-full bg-tint">
        <TalkingMark mood={speaking ? "speaking" : mood} audio={audio} size={36} />
      </span>
      <span className="text-[19px] font-semibold text-shadow-grey">Bridge</span>
    </div>
  );
}

function Bubble({ children }: { children: ReactNode }) {
  return <div className="w-fit max-w-[92%] rounded-[22px] rounded-tl-md bg-tint px-4 py-3 text-[19px] leading-[1.45] text-shadow-grey">{children}</div>;
}

export function useClip(src: string) {
  const ref = useRef<HTMLAudioElement>(null);
  const [el, setEl] = useState<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const a = ref.current;
    setEl(a);
    if (!a) return;
    const on = () => setPlaying(true);
    const off = () => setPlaying(false);
    a.addEventListener("play", on);
    a.addEventListener("pause", off);
    a.addEventListener("ended", off);
    return () => {
      a.pause();
      a.removeEventListener("play", on);
      a.removeEventListener("pause", off);
      a.removeEventListener("ended", off);
    };
  }, [src]);
  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) {
      document.querySelectorAll("audio").forEach((x) => x !== a && x.pause());
      a.play().catch(() => {}); // a quick pause cancels the start
    } else a.pause();
  };
  return { ref, el, playing, toggle };
}

function Shell({ view, children }: { view: View; children: ReactNode }) {
  return <div className={view === "phone" ? "flex flex-1 flex-col gap-4 px-5 pb-6" : "mx-auto flex min-h-full w-full max-w-[560px] flex-col gap-5 px-8 pt-10 pb-10"}>{children}</div>;
}

/** Her listen button, with the clip it plays. The clip says what the card says. */
function Listen({ t, src, clip: { ref: audioRef, playing, toggle } }: { t: (typeof baCopy)[Lang]; src: string; clip: ReturnType<typeof useClip> }) {
  return (
    <>
      <audio ref={audioRef} src={src} preload="none" />
      <Button data-tap="ba-listen" variant="ba" className="w-full" onClick={toggle} aria-pressed={playing}>
        <PlayIcon playing={playing} />
        {playing ? t.pause : t.listen}
      </Button>
    </>
  );
}

export const nextButton = "h-16 w-full rounded-[18px] border-2 border-line bg-white text-[19px] font-semibold text-shadow-grey focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_var(--color-spectrum)]";

/** What the loved one's screen can do in the demo. `tag` replaces the Preview label once it's shared. */
export type BaStep = { view: View; lang: Lang; tag?: string; onNext?: () => void };

function baNamed(c: MedicineCard, lang: Lang, plainer = true) {
  const key = c.title.startsWith("Metformin") ? "Metformin" : "Amlodipine";
  const look = pillLooks[key];
  // The plainer wording Kevin picked in beat 3 replaces the flagged Vietnamese term.
  const low = backTranslation[lang].find((r) => r.confidence === "low");
  const forText = key === "Metformin" && plainer && low?.fallback ? low.fallback : lang === "es" ? `Medicina ${c.for.charAt(0).toLowerCase()}${c.for.slice(1)}` : c.for;
  return { named: { for: forText, looks: look[lang], name: `${key === "Metformin" && lang === "es" ? "Metformina" : key} ${key === "Metformin" ? "500 mg" : "5 mg"}` }, pill: { shape: look.shape, color: look.color } };
}

/**
 * B1 · Hello: what changed, in one breath. `oneButton` (the demo, Dec 18) shows Next alone: there is
 * no clip of the greeting yet, and the metformin clip says something else. The board keeps both.
 */
export function BaHelloScreen({ view, lang, tag, oneButton, onNext }: BaStep & { oneButton?: boolean }) {
  const t = baCopy[lang];
  const src = audioFor(lang, "metformin");
  const clip = useClip(src);
  return (
    <div lang={lang} className="flex min-h-full flex-col">
      <Shell view={view}>
        <PreviewTag text={tag ?? t.preview} />
        <ChatHead speaking={clip.playing} audio={clip.el} />
        <Bubble>
          <b className="font-semibold">{t.greeting}</b> {t.sub}
        </Bubble>
        <TranslationLabel text={t.translated} lang={lang} />
        {oneButton ? (
          <div className="mt-auto pt-4">
            <Button data-tap="ba-next" variant="ba" className="w-full" onClick={onNext} disabled={!onNext}>
              {t.next}
            </Button>
          </div>
        ) : (
        <div className="mt-auto flex flex-col gap-3 pt-4">
          <Listen t={t} src={src} clip={clip} />
          <button type="button" className="h-16 w-full rounded-[18px] border-2 border-line bg-white text-[19px] font-semibold text-shadow-grey focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_var(--color-spectrum)]">
            {t.next}
          </button>
        </div>
        )}
      </Shell>
    </div>
  );
}

/** B2 · The changed medicine, named 3 ways, with her listen button. */
export function BaMedicineScreen({ view, lang, tag, plainer, onNext }: BaStep & { plainer?: boolean }) {
  const t = baCopy[lang];
  const c = outputs[lang].cards.find((x): x is MedicineCard => x.type === "medicine" && x.change === "dose_changed")!;
  const { named, pill } = baNamed(c, lang, plainer);
  const tricky = backTranslation[lang].some((r) => r.confidence === "low");
  const src = audioFor(lang, tricky && plainer === false ? "metformin-original" : "metformin");
  const clip = useClip(src);
  return (
    <div lang={lang} className="flex min-h-full flex-col">
      <Shell view={view}>
        <PreviewTag text={tag ?? t.preview} />
        <ChatHead speaking={clip.playing} audio={clip.el} />
        <MedCard size="ba" lang={lang} named={named} pill={pill} takeLabel={t.take} take={c.take} changeLabel={t.changed} changed newBottle={t.newBottle} illustration={t.illustration} />
        <TranslationLabel text={t.translated} lang={lang} />
        <div className="mt-auto flex flex-col gap-3 pt-2">
          <Listen t={t} src={src} clip={clip} />
          {onNext ? (
            <button type="button" data-tap="ba-next" onClick={onNext} className={nextButton}>
              {t.next}
            </button>
          ) : null}
        </div>
      </Shell>
    </div>
  );
}

/** B3 · Important today: low sugar steps and when to call 911 (static, never animated). */
export function BaImportantScreen({ view, lang, tag, onNext }: BaStep) {
  const t = baCopy[lang];
  const src = audioFor(lang, "important");
  const clip = useClip(src);
  const cards = outputs[lang].cards.filter((c) => c.type === "important_today");
  const low = cards.find((c) => c.sources.includes(14));
  const urgent = cards.find((c) => c.sources.includes(16));
  return (
    <div lang={lang} className="flex min-h-full flex-col">
      <Shell view={view}>
        <PreviewTag text={tag ?? t.preview} />
        {low && low.type === "important_today" ? (
          <section className="rounded-[22px] border border-line bg-white px-5 py-4">
            <h3 className="text-[21px] font-semibold text-shadow-grey">{low.title}</h3>
            <p className="mt-1 text-[19px] leading-[1.45] text-shadow-grey">{low.text}</p>
          </section>
        ) : null}
        {urgent && urgent.type === "important_today" ? <EmergencyCard big lang={lang} title={urgent.title} text={urgent.text} call={emergency.call[lang]} /> : null}
        <TranslationLabel text={t.translated} lang={lang} />
        <div className="mt-auto flex flex-col gap-3 pt-2">
          <Listen t={t} src={src} clip={clip} />
          <button type="button" data-tap="ba-next" onClick={onNext} className="h-16 w-full rounded-[18px] border-2 border-line bg-white text-[19px] font-semibold text-shadow-grey focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_var(--color-spectrum)]">
            {t.next}
          </button>
        </div>
      </Shell>
    </div>
  );
}

/** B4 · Done today. The last card, with a way back to the start. */
export function BaDoneScreen({ view, lang, tag, missing, onAgain }: BaStep & { missing?: boolean; onAgain: () => void }) {
  const t = baCopy[lang];
  const src = audioFor(lang, "flu");
  const clip = useClip(src);
  // A line missing from the photo never becomes a card.
  const c = missing ? undefined : outputs[lang].cards.find((x) => x.type === "done_today");
  return (
    <div lang={lang} className="flex min-h-full flex-col">
      <Shell view={view}>
        <PreviewTag text={tag ?? t.preview} />
        <ChatHead speaking={clip.playing} audio={clip.el} mood="smile" />
        {c && c.type === "done_today" ? (
          <section className="rounded-[22px] border border-line bg-white px-5 py-4">
            <h3 className="text-[21px] font-semibold text-shadow-grey">{c.title}</h3>
            <p className="mt-1 text-[19px] leading-[1.45] text-shadow-grey">{c.text}</p>
          </section>
        ) : null}
        <TranslationLabel text={t.translated} lang={lang} />
        <div className="mt-auto flex flex-col gap-3 pt-2">
          {c ? <Listen t={t} src={src} clip={clip} /> : null}
          <button type="button" onClick={onAgain} className={nextButton}>
            {t.again}
          </button>
        </div>
      </Shell>
    </div>
  );
}

/** Side by side only: their phone before anything is shared. The words are for the viewer, in English. */
export function BaWaitingScreen({ text, sending }: { text: string; sending: boolean }) {
  return (
    <div lang="en" className="flex min-h-full flex-col items-center justify-center gap-5 px-9 pb-16 text-center">
      <span className="flex size-24 items-center justify-center rounded-full bg-tint">
        <TalkingMark mood={sending ? "thinking" : "rest"} size={58} />
      </span>
      <p className="text-[17px] leading-relaxed text-smoky-rose">{text}</p>
    </div>
  );
}
