"use client";

// Where an own-note run is. Keys, note, results and voice clips live only in this page's memory: leaving,
// reloading or locking clears them (OwnShell starts over when the page is hidden). The gates: every unclear word is answered, every card is checked by a person, and
// nothing is shared before the approval and its 10 second undo.

import { useEffect, useRef, useState } from "react";
import { approve as approveCopy } from "@/content/app";
import { answerWord, backTranslate, checkCards, checkSummary, emergencyLines, readPhotos, roles, toLines, writeCards, type CheckedCard, type Flag, type Lang, type Output, type Patient, type SummaryRow, type Unclear } from "@/lib/own/pipeline";
import { ProviderError, type ErrorKind, type Photo, type Provider } from "@/lib/own/providers";
import { speak } from "@/lib/own/speech";
import type { Keys } from "@/lib/own/vault";

export type OwnStep = "keys" | "note" | "run" | "missing" | "words" | "stopped" | "results" | "check" | "approve";
export type Stage = "read" | "write" | "check";
export type PhotoIn = Photo & { name: string };
export type NoteIn = { mode: "text" | "photo"; text: string; photos: PhotoIn[]; patient: Patient; lang: Lang; madeUp: boolean };

const emptyNote: NoteIn = { mode: "text", text: "", photos: [], patient: { name: "", born: "" }, lang: "vi", madeUp: false };

const start = {
  step: "note" as OwnStep,
  stage: "write" as Stage,
  error: null as null | { kind: ErrorKind; provider: Provider },
  lines: [] as string[],
  unclear: [] as Unclear[],
  asked: 0,
  missing: null as string | null,
  output: null as Output | null,
  summary: [] as SummaryRow[],
  flags: [] as Flag[],
  cards: [] as CheckedCard[],
  /** Your decision on each card. A held card never gets one. */
  verdicts: {} as Record<number, boolean>,
  share: "idle" as "idle" | "undo" | "shared",
  endsAt: 0,
  at: 0,
};
type State = typeof start;

export function useOwn() {
  const [keys, setKeys] = useState<Keys | null>(null);
  const [note, setNote] = useState<NoteIn>(emptyNote);
  const [s, set] = useState<State>({ ...start, step: "keys" });
  const ctrl = useRef<AbortController | null>(null);
  const patch = (p: Partial<State>) => set((x) => ({ ...x, ...p }));

  // Voice clips by card, kept so what you heard is the same clip your loved one hears.
  const clips = useRef(new Map<CheckedCard, string>());
  const voice = useRef<AbortController | null>(null);
  const dropClips = () => {
    voice.current?.abort();
    voice.current = null;
    clips.current.forEach((url) => URL.revokeObjectURL(url));
    clips.current.clear();
  };

  useEffect(
    () => () => {
      ctrl.current?.abort();
      dropClips();
    },
    [],
  );

  useEffect(() => {
    if (s.share !== "undo") return;
    const t = setTimeout(() => set((x) => (x.share === "undo" ? { ...x, share: "shared", at: 0 } : x)), Math.max(0, s.endsAt - Date.now()));
    return () => clearTimeout(t);
  }, [s.share, s.endsAt]);

  const who = keys ? roles(keys, note.lang) : null;

  /** One provider step at a time. A cancelled step never writes its result. */
  async function step(stage: Stage, provider: Provider, work: (signal: AbortSignal) => Promise<Partial<State>>): Promise<Partial<State> | null> {
    ctrl.current?.abort();
    const c = (ctrl.current = new AbortController());
    patch({ step: "run", stage, error: null });
    try {
      const done = await work(c.signal);
      if (c.signal.aborted) return null;
      patch(done);
      return done;
    } catch (e) {
      if (!c.signal.aborted) patch({ error: e instanceof ProviderError ? { kind: e.kind, provider: e.provider } : { kind: "other", provider } });
      return null;
    }
  }

  async function read() {
    const r = await step("read", who!.writer, async (signal) => {
      const got = await readPhotos(keys!, who!.writer, note.photos, signal);
      return { lines: got.lines, unclear: got.unclear, missing: got.missing, asked: 0 };
    });
    if (!r) return;
    if (r.missing) patch({ step: "missing" });
    else afterMissing(r.lines!, r.unclear!);
  }

  function afterMissing(lines = s.lines, unclear = s.unclear) {
    if (unclear.length) patch({ step: "words" });
    else void write(lines);
  }

  async function write(lines: string[]) {
    const r = await step("write", who!.writer, async (signal) => {
      const output = await writeCards(keys!, who!.writer, lines, note.lang, note.patient, signal);
      return { output, ...checkSummary(output, lines) };
    });
    if (!r) return;
    const out = r.output!;
    if (!out.doc_check.is_medical_note || (!out.cards.length && !r.summary!.length)) patch({ step: "stopped" });
    else void check(out, lines);
  }

  async function check(out: Output, lines: string[]) {
    await step("check", who!.checker, async (signal) => {
      const back = await backTranslate(keys!, who!.checker, out.cards, note.lang, signal);
      return { cards: checkCards(out.cards, back, lines, note.lang), step: "results" };
    });
  }

  const ready = s.cards.filter((c, i) => !c.hold && s.verdicts[i] === true);

  return {
    ...s,
    keys,
    note,
    who,
    ready,
    emergency: emergencyLines(s.lines),
    /** The card's clip as a playable URL: made once, on the first tap. */
    clip: async (c: CheckedCard, lines: string[]): Promise<string> => {
      const have = clips.current.get(c);
      if (have) return have;
      const a = (voice.current ??= new AbortController());
      const data = await speak(keys!.google!, lines, note.lang, a.signal);
      a.signal.throwIfAborted();
      const made = clips.current.get(c);
      if (made) return made;
      const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(data), (x) => x.charCodeAt(0))], { type: "audio/mpeg" }));
      clips.current.set(c, url);
      return url;
    },
    unlock: (k: Keys) => {
      setKeys(k);
      patch({ step: "note" });
    },
    lock: () => {
      ctrl.current?.abort();
      dropClips();
      setKeys(null);
      setNote(emptyNote);
      set({ ...start, step: "keys" });
    },
    editNote: (p: Partial<NoteIn>) => setNote((n) => ({ ...n, ...p })),
    begin: () => {
      const lines = note.mode === "text" ? toLines(note.text) : [];
      dropClips();
      set({ ...start, step: "run", lines });
      if (note.mode === "text") void write(lines);
      else void read();
    },
    retry: () => {
      if (s.stage === "read") void read();
      else if (s.stage === "write") void write(s.lines);
      else void check(s.output!, s.lines);
    },
    cancel: () => {
      ctrl.current?.abort();
      set({ ...start, step: "note" });
    },
    continueMissing: () => afterMissing(),
    answer: (word: string | null) => {
      const lines = answerWord(s.lines, s.unclear[s.asked].id, word);
      const last = s.asked + 1 >= s.unclear.length;
      patch({ lines, asked: last ? s.asked : s.asked + 1 });
      if (last) void write(lines);
    },
    go: (to: OwnStep) => patch({ step: to }),
    decide: (i: number, ok: boolean) => set((x) => ({ ...x, verdicts: { ...x.verdicts, [i]: ok } })),
    approve: () => patch({ share: "undo", endsAt: Date.now() + approveCopy.seconds * 1000 }),
    undo: () => patch({ share: "idle" }),
    setAt: (at: number) => patch({ at }),
    again: () => {
      dropClips();
      setNote((n) => ({ ...emptyNote, lang: n.lang }));
      set(start);
    },
  };
}

export type Own = ReturnType<typeof useOwn>;
