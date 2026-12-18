"use client";

// Hearing an own-note card. With a Gemini key it's the picked AI voice; without one, a voice that lives on
// this device (never an online one, which would send the card's words to someone else). Plays only on tap.

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ba as baCopy } from "@/content/app";
import { own, ownBa } from "@/content/own";
import { type CheckedCard, type Lang } from "@/lib/own/pipeline";
import { spokenLines } from "@/lib/own/speech";
import { Button, PlayIcon } from "../ui";
import { cardRows } from "./cardRows";
import type { Own } from "./useOwn";

const deviceVoice = (lang: Lang) => window.speechSynthesis?.getVoices().find((v) => v.localService && v.lang.toLowerCase().startsWith(lang));

function useDeviceVoice(lang: Lang) {
  return useSyncExternalStore(
    (fn) => {
      window.speechSynthesis?.addEventListener("voiceschanged", fn);
      return () => window.speechSynthesis?.removeEventListener("voiceschanged", fn);
    },
    () => !!deviceVoice(lang),
    () => false,
  );
}

export function useCardVoice(o: Own, c: CheckedCard) {
  const lang = o.note.lang;
  // Says everything the card shows, the "dose changed" or "stopped" label included.
  const lines = useMemo(() => {
    const change = c.card.type === "medicine" && c.card.change !== "none" ? [{ text: ownBa[lang].change[c.card.change] }] : [];
    return spokenLines(c.text.title, [...change, ...cardRows(c, lang)], lang);
  }, [c, lang]);
  const device = useDeviceVoice(lang);
  const ref = useRef<HTMLAudioElement>(null);
  const [el, setEl] = useState<HTMLAudioElement | null>(null);
  const [state, setState] = useState<"idle" | "making" | "playing" | "failed">("idle");
  const here = useRef(true);
  const utter = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    here.current = true;
    const a = ref.current;
    setEl(a);
    return () => {
      here.current = false;
      a?.pause();
      if (utter.current) window.speechSynthesis.cancel();
    };
  }, []);

  const toggle = async () => {
    const a = ref.current;
    if (!lines || !a || state === "making") return;
    if (state === "playing") {
      if (utter.current) window.speechSynthesis.cancel();
      else a.pause();
      return;
    }
    document.querySelectorAll("audio").forEach((x) => x !== a && x.pause());
    window.speechSynthesis?.cancel();
    if (!o.keys?.google) {
      const u = new SpeechSynthesisUtterance(lines.join("\n"));
      u.voice = deviceVoice(lang) ?? null;
      u.lang = u.voice?.lang ?? lang;
      u.rate = 0.85;
      u.onend = u.onerror = () => {
        if (utter.current === u) utter.current = null;
        if (here.current) setState("idle");
      };
      utter.current = u;
      setState("playing");
      window.speechSynthesis.speak(u);
      return;
    }
    try {
      if (!a.src) {
        setState("making");
        const url = await o.clip(c, lines);
        if (!here.current) return;
        a.src = url;
      }
    } catch {
      if (here.current) setState("failed");
      return;
    }
    setState("idle");
    // Some browsers want a fresh tap after the wait. The button is ready for it.
    await a.play().catch(() => {});
  };

  return {
    lines,
    can: !!lines && (!!o.keys?.google || device),
    el,
    state,
    toggle,
    audio: <audio ref={ref} preload="none" onPlay={() => setState("playing")} onPause={() => setState("idle")} onEnded={() => setState("idle")} onError={() => setState("failed")} />,
  };
}

/** Your side: hear the card before you decide. */
export function HearCard({ o, c }: { o: Own; c: CheckedCard }) {
  const v = useCardVoice(o, c);
  const t = own.voice;
  const say = !v.lines ? t.unsure : !v.can ? t.noVoice : v.state === "failed" ? t.failed : t.hint;
  return (
    <div className="mx-4 mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
      {v.audio}
      {v.can ? (
        <Button variant="secondary" aria-label={`${v.state === "playing" ? t.stop : t.hear}: ${c.text.title}`} aria-busy={v.state === "making"} onClick={v.toggle}>
          <PlayIcon playing={v.state === "playing"} />
          {v.state === "making" ? t.making : v.state === "playing" ? t.stop : t.hear}
        </Button>
      ) : null}
      <p role={v.state === "failed" ? "alert" : undefined} className="min-w-0 flex-1 basis-[180px] text-[13.5px] leading-snug text-body">
        {say}
      </p>
    </div>
  );
}

/** Their side: the same big Listen button as the demo. */
export function ListenCard({ v, lang }: { v: ReturnType<typeof useCardVoice>; lang: Lang }) {
  const t = baCopy[lang];
  if (!v.can) return v.audio;
  return (
    <>
      {v.audio}
      {v.state === "failed" ? (
        <p role="alert" className="text-[17px] leading-snug text-body">
          {ownBa[lang].failed}
        </p>
      ) : null}
      <Button variant="ba" className="w-full" aria-busy={v.state === "making"} onClick={v.toggle}>
        <PlayIcon playing={v.state === "playing"} />
        {v.state === "making" ? ownBa[lang].wait : v.state === "playing" ? t.pause : t.listen}
      </Button>
    </>
  );
}
