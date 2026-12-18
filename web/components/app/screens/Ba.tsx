"use client";

// Bà's screens: short, familiar (Messenger-like), her name, never rushed, no auto-advance.
// Hanken only (never Sora). 64px buttons. The translation label is always on screen, in her language.
// In Week 3 nothing reaches Bà without Kevin's approval, so these frames carry a family-facing
// "Preview" label. Case 1 only.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ba as baCopy } from "@/content/app";
import { backTranslation, outputs, pillLooks, type Lang, type MedicineCard } from "@/content/demo/case1";
import { MedCard } from "../MedCard";
import { TalkingMark } from "../TalkingMark";
import { Button, EmergencyCard, TranslationLabel } from "../ui";
import type { View } from "./Family";

const clip: Record<Lang, string> = { vi: "/audio/vi-metformin-evening.mp3", es: "/audio/es-metformin-evening.mp3" };

function PreviewTag({ text }: { text: string }) {
  return (
    <p lang="en" className="mx-auto w-fit rounded-full border border-dashed border-smoky-rose/50 px-3 py-1 text-[12px] font-medium text-smoky-rose">
      {text}
    </p>
  );
}

/** Messenger-like header: Bridge's face, big and calm. */
function ChatHead({ speaking, audio }: { speaking: boolean; audio: HTMLAudioElement | null }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-14 items-center justify-center rounded-full bg-tint">
        <TalkingMark mood={speaking ? "speaking" : "rest"} audio={audio} size={36} />
      </span>
      <span className="text-[19px] font-semibold text-shadow-grey">Bridge</span>
    </div>
  );
}

function Bubble({ children }: { children: ReactNode }) {
  return <div className="w-fit max-w-[92%] rounded-[22px] rounded-tl-md bg-tint px-4 py-3 text-[19px] leading-[1.45] text-shadow-grey">{children}</div>;
}

function useClip(lang: Lang) {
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
  }, [lang]);
  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) {
      document.querySelectorAll("audio").forEach((x) => x !== a && x.pause());
      void a.play();
    } else a.pause();
  };
  return { ref, el, playing, toggle };
}

function Shell({ view, children }: { view: View; children: ReactNode }) {
  return <div className={view === "phone" ? "flex min-h-full flex-col gap-4 px-5 pb-6" : "mx-auto flex min-h-full w-full max-w-[560px] flex-col gap-5 px-8 pt-10 pb-10"}>{children}</div>;
}

function baNamed(c: MedicineCard, lang: Lang) {
  const key = c.title.startsWith("Metformin") ? "Metformin" : "Amlodipine";
  const look = pillLooks[key];
  // The plainer wording Kevin picked in beat 3 replaces the flagged Vietnamese term.
  const low = backTranslation[lang].find((r) => r.confidence === "low");
  const forText = key === "Metformin" && low?.fallback ? low.fallback : lang === "es" ? `Medicina ${c.for.charAt(0).toLowerCase()}${c.for.slice(1)}` : c.for;
  return { named: { for: forText, looks: look[lang], name: `${key === "Metformin" && lang === "es" ? "Metformina" : key} ${key === "Metformin" ? "500 mg" : "5 mg"}` }, pill: { shape: look.shape, color: look.color } };
}

/** B1 · Hello: what changed, in one breath. */
export function BaHelloScreen({ view, lang }: { view: View; lang: Lang }) {
  const t = baCopy[lang];
  const { ref, el, playing, toggle } = useClip(lang);
  return (
    <div lang={lang} className="min-h-full">
      <Shell view={view}>
        <PreviewTag text={t.preview} />
        <ChatHead speaking={playing} audio={el} />
        <Bubble>
          <b className="font-semibold">{t.greeting}</b> {t.sub}
        </Bubble>
        <TranslationLabel text={t.translated} lang={lang} />
        <div className="mt-auto flex flex-col gap-3 pt-4">
          <audio ref={ref} src={clip[lang]} preload="none" />
          <Button variant="ba" className="w-full" onClick={toggle} aria-pressed={playing}>
            <svg width="16" height="18" viewBox="0 0 14 16" aria-hidden="true">
              {playing ? <path d="M2 1.5h3.5v13H2zM8.5 1.5H12v13H8.5z" fill="currentColor" /> : <path d="M1 1.5l12 6.5-12 6.5z" fill="currentColor" />}
            </svg>
            {playing ? t.pause : t.listen}
          </Button>
          <button type="button" className="h-16 w-full rounded-[18px] border-2 border-line bg-white text-[19px] font-semibold text-shadow-grey focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_var(--color-spectrum)]">
            {t.next}
          </button>
        </div>
      </Shell>
    </div>
  );
}

/** B2 · The changed medicine, named 3 ways, with her listen button. */
export function BaMedicineScreen({ view, lang }: { view: View; lang: Lang }) {
  const t = baCopy[lang];
  const c = outputs[lang].cards.find((x): x is MedicineCard => x.type === "medicine" && x.change === "dose_changed")!;
  const { named, pill } = baNamed(c, lang);
  const { ref, el, playing, toggle } = useClip(lang);
  return (
    <div lang={lang} className="min-h-full">
      <Shell view={view}>
        <PreviewTag text={t.preview} />
        <ChatHead speaking={playing} audio={el} />
        <MedCard size="ba" lang={lang} named={named} pill={pill} takeLabel={t.take} take={c.take} changeLabel={t.changed} changed newBottle={t.newBottle} illustration={t.illustration} />
        <TranslationLabel text={t.translated} lang={lang} />
        <div className="mt-auto flex flex-col gap-3 pt-2">
          <audio ref={ref} src={clip[lang]} preload="none" />
          <Button variant="ba" className="w-full" onClick={toggle} aria-pressed={playing}>
            <svg width="16" height="18" viewBox="0 0 14 16" aria-hidden="true">
              {playing ? <path d="M2 1.5h3.5v13H2zM8.5 1.5H12v13H8.5z" fill="currentColor" /> : <path d="M1 1.5l12 6.5-12 6.5z" fill="currentColor" />}
            </svg>
            {playing ? t.pause : t.listen}
          </Button>
        </div>
      </Shell>
    </div>
  );
}

/** B3 · Important today: low sugar steps and when to call 911 (static, never animated). */
export function BaImportantScreen({ view, lang }: { view: View; lang: Lang }) {
  const t = baCopy[lang];
  const cards = outputs[lang].cards.filter((c) => c.type === "important_today");
  const low = cards.find((c) => c.sources.includes(14));
  const urgent = cards.find((c) => c.sources.includes(16));
  return (
    <div lang={lang} className="min-h-full">
      <Shell view={view}>
        <PreviewTag text={t.preview} />
        {low && low.type === "important_today" ? (
          <section className="rounded-[22px] border border-line bg-white px-5 py-4">
            <h3 className="text-[21px] font-semibold text-shadow-grey">{low.title}</h3>
            <p className="mt-1 text-[19px] leading-[1.45] text-shadow-grey">{low.text}</p>
          </section>
        ) : null}
        {urgent && urgent.type === "important_today" ? <EmergencyCard lang={lang} title={urgent.title} text={urgent.text} /> : null}
        <TranslationLabel text={t.translated} lang={lang} />
        <div className="mt-auto pt-2">
          <button type="button" className="h-16 w-full rounded-[18px] border-2 border-line bg-white text-[19px] font-semibold text-shadow-grey focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_var(--color-spectrum)]">
            {t.next}
          </button>
        </div>
      </Shell>
    </div>
  );
}
