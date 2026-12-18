"use client";

// Where the demo is: your side's step, what's been decided, and what has reached the loved one.
// The gates live here: the word check can't be skipped, and nothing is shared before the approval
// and its 10 second undo.

import { useEffect, useState } from "react";
import { approve } from "@/content/app";

export type Step = "scope" | "upload" | "missing" | "progress" | "word" | "results" | "verify" | "approve";

const start = {
  step: "scope" as Step,
  /** The photo has a part missing and you chose to continue. */
  missing: false,
  wordDone: false,
  /** Which recorded step the replay is on. */
  replay: 0,
  /** Plainer words for the tricky term: null until you pick. */
  plainer: null as boolean | null,
  share: "idle" as "idle" | "undo" | "shared",
  endsAt: 0,
  /** The loved one's screen: hello, medicine, important, done. */
  ba: 0,
};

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
    reset: () => set(start),
  };
}

export type Demo = ReturnType<typeof useDemo>;
