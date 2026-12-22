"use client";

// Where the demo is: your side's step, what's been decided, and what has reached the loved one.
// The gates live here: the word check can't be skipped, and nothing is shared before the approval
// and its 10 second undo.

import type { TeachId, TeachResult } from "@/content/demo/teachback";
import { useEffect, useState } from "react";
import { approve } from "@/content/app";
import { demoPerson, type Person } from "@/content/onboarding";
import { backTranslation, type Lang } from "@/content/demo/case1";
import { chatQuestion, seedQuestions, type Question } from "@/content/demo/questions";
import type { TimeSlot } from "@/lib/own/pipeline";

export type Step = "scope" | "pair" | "upload" | "missing" | "progress" | "word" | "results" | "verify" | "approve";

const start = {
  step: "scope" as Step,
  /** Onboarding: who the loved one is (typed on their phone by a helper) and who you are. */
  person: demoPerson as Person,
  /** Their phone is set up and showing its code. */
  /** Their phone's first screen: a language was picked. */
  langPicked: false,
  theirDone: false,
  /** You entered the code: the two phones are connected. */
  paired: false,
  /** The photo has a part missing and you chose to continue. */
  missing: false,
  wordDone: false,
  /** Which recorded step the replay is on. */
  replay: 0,
  /** Plainer words for the tricky term: null until you pick. */
  plainer: null as boolean | null,
  share: "idle" as "idle" | "undo" | "shared",
  endsAt: 0,
  /** The loved one's screen, an index into BA_SCREENS. */
  ba: 0,
  /** The held amlodipine card's time, set by a caregiver at approval (the note gives none). */
  amloTime: null as TimeSlot | null,
  /** Teach-back on their phone: how each check went (shown on your side). */
  teach: {} as Partial<Record<TeachId, TeachResult>>,
  /** The chat: recorded questions asked, in order (ids from content/demo/chat.ts). */
  asked: [] as string[],
  /** Questions for the clinic: the flags seed them; these are the chat's adds, what was
   * removed (restorable) and the caregiver's own wording. */
  chatQs: [] as { id: string; text: string }[],
  removedQs: [] as string[],
  editedQs: {} as Record<string, string>,
  /** The loved one tapped Call 911 (their phone keeps the time), then chose to text the caregiver. Simulated. */
  tapped911: 0,
  ping: "none" as "none" | "asked" | "texted" | "notNow",
  /** Goes up when the walkthrough steps back: the screens start fresh (their own tabs and picks too). */
  epoch: 0,
};
export type DemoState = typeof start;

const LAST_REPLAY = 3;

export function useDemo() {
  const [d, set] = useState(start);
  const patch = (p: Partial<typeof start>) => set((x) => ({ ...x, ...p }));
  // Line 17 can't need checking if it isn't in the photo.
  const needsWord = !d.wordDone && !d.missing;

  // The undo window is real time: it keeps running if you look at the other screen.
  useEffect(() => {
    if (d.share !== "undo") return;
    const t = setTimeout(() => set((x) => (x.share === "undo" ? { ...x, share: "shared", ba: 0 } : x)), Math.max(0, d.endsAt - Date.now()));
    return () => clearTimeout(t);
  }, [d.share, d.endsAt]);

  return {
    ...d,
    needsWord: needsWord && d.step === "progress" && d.replay > 0,
    go: (step: Step) => patch({ step }),
    start: () => patch({ step: d.paired ? "upload" : "pair" }),
    setPerson: (p: Partial<Person>) => set((x) => ({ ...x, person: { ...x.person, ...p } })),
    pickLang: () => patch({ langPicked: true }),
    theirSave: () => patch({ theirDone: true }),
    pair: () => patch({ paired: true, step: "upload" }),
    /** Demo: the made-up family, both phones set up and connected. */
    skipSetup: () => patch({ person: demoPerson, langPicked: true, theirDone: true, paired: true, step: "upload" }),
    useNote: () => patch({ step: "progress", missing: false, replay: 0 }),
    continueWithMissing: () => patch({ step: "progress", missing: true, replay: 0 }),
    nextReplay: () => {
      if (needsWord && d.replay > 0) patch({ step: "word" });
      else if (d.replay >= LAST_REPLAY) patch({ step: "results" });
      else patch({ replay: d.replay + 1 });
    },
    skipReplay: () => patch(needsWord ? { step: "word", replay: 1 } : { step: "results" }),
    confirmWord: () => patch({ step: "progress", wordDone: true }),
    setPlainer: (plainer: boolean) => patch({ plainer }),
    approve: () => patch({ share: "undo", endsAt: Date.now() + approve.seconds * 1000 }),
    undo: () => patch({ share: "idle" }),
    shareNow: () => patch({ share: "shared", ba: 0 }),
    setBa: (ba: number) => patch({ ba }),
    setAmloTime: (t: TimeSlot) => patch({ amloTime: t }),
    /** Their screens, in order: amlodipine joins once a caregiver set its time. */
    screens: theirScreens(d.amloTime),
    teachResult: (id: TeachId, r: TeachResult) => set((x) => ({ ...x, teach: { ...x.teach, [id]: x.teach[id] && r === "skipped" ? x.teach[id] : r } })),
    ask: (id: string) => set((x) => (x.asked.includes(id) ? x : { ...x, asked: [...x.asked, id] })),
    addQuestion: (id: string, text: string) =>
      set((x) => ({ ...x, chatQs: x.chatQs.some((q) => q.id === id) ? x.chatQs : [...x.chatQs, { id, text }], removedQs: x.removedQs.filter((r) => r !== id) })),
    removeQuestion: (id: string) => set((x) => ({ ...x, removedQs: [...x.removedQs.filter((r) => r !== id), id] })),
    restoreQuestion: (id: string) => set((x) => ({ ...x, removedQs: x.removedQs.filter((r) => r !== id) })),
    editQuestion: (id: string, text: string) => set((x) => ({ ...x, editedQs: { ...x.editedQs, [id]: text } })),
    /** Their phone: Call 911 was tapped. The demo never dials. */
    tap911: () => patch({ tapped911: Date.now(), ping: d.paired ? "asked" : "none" }),
    answerPing: (text: boolean) => patch({ ping: text ? "texted" : "notNow" }),
    dismissPing: () => patch({ ping: "notNow" }),
    reset: () => set((x) => ({ ...start, epoch: x.epoch + 1 })),
    /** Everything the demo knows, to step back to later. */
    state: d,
    /** Go back to a saved moment. An undo window that was running starts its 10 seconds again. */
    restore: (s: DemoState) => set((x) => ({ ...s, epoch: x.epoch + 1, endsAt: s.share === "undo" ? Date.now() + approve.seconds * 1000 : s.endsAt })),
  };
}

export type Demo = ReturnType<typeof useDemo>;

/** The caregiver keeps a weak translation line as is: that line is held for an interpreter. */
export const heldLine = (d: { plainer: boolean | null }, lang: Lang) => d.plainer === false && backTranslation[lang].some((r) => r.confidence === "low" && !!r.fallback);

/** The questions for the clinic now: flag seeds, then chat adds, with the caregiver's edits; removed ones apart. */
/** Their phone, in order: each card, with a teach-back check after Medicines and after Warnings. */
export const BA_SCREENS = ["hello", "medicine", "teach-medicine", "important", "teach-warning", "done"] as const;
export type BaScreen = (typeof BA_SCREENS)[number] | "amlodipine";
export function theirScreens(amloTime: TimeSlot | null): BaScreen[] {
  return amloTime ? ["hello", "medicine", "teach-medicine", "amlodipine", "important", "teach-warning", "done"] : [...BA_SCREENS];
}

export function questionList(d: Demo, lang: Lang) {
  const seeds = seedQuestions(lang, d.person.pronoun, heldLine(d, lang));
  const all: Question[] = [...seeds, ...d.chatQs.filter((c) => !seeds.some((s) => s.id === c.id)).map((c) => chatQuestion(c.id, c.text))].map((q) =>
    d.editedQs[q.id] ? { ...q, text: d.editedQs[q.id] } : q,
  );
  return { active: all.filter((q) => !d.removedQs.includes(q.id)), removed: all.filter((q) => d.removedQs.includes(q.id)) };
}
