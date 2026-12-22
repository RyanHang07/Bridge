"use client";

// Teach-back on the loved one's phone: its own screen after a card, with a small copy of that card on
// top so it stays in view. It fits one phone screen with no scrolling. Three picture choices, never
// yes/no. A wrong pick gets the same facts said another way and the same question again; nothing is marked wrong. Next is always there: it's a check
// of Bridge's explanation, not a test, and it never rushes or blocks them.

import { useState } from "react";
import { ba as baCopy } from "@/content/app";
import { outputs, type MedicineCard } from "@/content/demo/case1";
import { teach, teachAudio, teachIntro, type TeachId, type TeachResult } from "@/content/demo/teachback";
import { TeachPic } from "../TeachPics";
import { Button, PlayIcon, TranslationLabel } from "../ui";
import { TalkingMark } from "../TalkingMark";
import { nextButton, PreviewTag, Shell, useClip, type BaStep } from "./Ba";

export function BaTeachScreen({ view, lang, tag, id, result, onResult, onNext }: BaStep & { id: TeachId; result?: TeachResult; onResult: (r: TeachResult) => void }) {
  const t = baCopy[lang];
  const q = teach[lang][id];
  const [tried, setTried] = useState<string[]>([]);
  const solved = result === "first" || result === "again";
  const again = tried.length > 0 && !solved;
  const { ref: askRef, el: askEl, playing: askPlaying, toggle: askToggle } = useClip(teachAudio(lang, id, "ask"));
  const { ref: saidRef, el: saidEl, playing: saidPlaying, toggle: saidToggle } = useClip(teachAudio(lang, id, "again"));
  const playing = again ? saidPlaying : askPlaying;
  const toggle = again ? saidToggle : askToggle;

  // The card being checked, small, so it stays in view.
  const cards = outputs[lang].cards;
  const card = id === "medicine" ? cards.find((c): c is MedicineCard => c.type === "medicine" && c.change === "dose_changed") : cards.find((c) => c.type === "important_today" && c.sources.includes(14));

  const pick = (choice: string, right?: boolean) => {
    if (solved) return;
    if (right) onResult(tried.length ? "again" : "first");
    else {
      setTried((x) => [...x, choice]);
      if (!saidPlaying) saidToggle(); // say it another way, out loud too
    }
  };

  return (
    <div lang={lang} className="flex min-h-full flex-col">
      <Shell view={view} tight>
        <PreviewTag text={tag ?? t.preview} />
        {/* Hidden while Bridge says it another way: that message repeats the card's facts. */}
        {card && !again ? (
          <section data-teach-card="" className="rounded-[16px] border border-line bg-white px-3.5 py-2 text-[16px] leading-[1.35] text-shadow-grey">
            <b className="font-semibold">{card.type === "medicine" ? `${lang === "es" ? "Metformina" : "Metformin"} 500 mg` : card.title}</b>
            {" · "}
            {card.type === "medicine" ? (
              <>
                {t.take}: {card.take}
              </>
            ) : card.type === "important_today" ? (
              card.text
            ) : null}
          </section>
        ) : null}
        {/* Bridge's face beside its message, like Messenger. */}
        <div className="flex items-start gap-2.5">
          <span className="flex size-11 flex-none items-center justify-center rounded-full bg-tint">
            <TalkingMark mood={playing ? "speaking" : solved ? "smile" : "rest"} audio={again ? saidEl : askEl} size={28} />
          </span>
          <div className="min-w-0 flex-1 rounded-[20px] rounded-tl-md bg-tint px-3.5 py-2.5 text-[18px] leading-[1.4] text-shadow-grey">
            {/* Said once, on the first check; the second goes straight to its question. */}
            {id === "medicine" && !tried.length && !solved ? <span className="block text-[16px] text-body">{teachIntro[lang]}</span> : null}
            <span id={`teach-${id}-q`} className={`block font-semibold ${id === "medicine" && !tried.length && !solved ? "mt-0.5" : ""}`}>
              {q.question}
            </span>
            {/* Said aloud too; announced, never alarming: no red, no "wrong". */}
            <span role="status" aria-live="polite" className="block">
              {solved || again ? <span className="mt-1.5 block border-t border-shadow-grey/10 pt-1.5 text-[17px]">{solved ? q.thanks : q.again}</span> : null}
            </span>
          </div>
        </div>
        <div role="group" aria-labelledby={`teach-${id}-q`} data-teach={id} className="flex flex-col gap-2">
          {/* Once answered, only the chosen picture stays. */}
          {q.choices.filter((c) => !solved || c.right).map((c) => {
            const chosen = solved && c.right;
            const wasTried = tried.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                data-choice={c.id}
                data-tap={c.right ? `teach-${id}-right` : c.id === q.choices.find((x) => !x.right)?.id ? `teach-${id}-other` : undefined}
                aria-pressed={chosen || wasTried}
                disabled={solved && !c.right}
                onClick={() => pick(c.id, c.right)}
                className={`flex min-h-16 w-full items-center gap-3 rounded-[18px] border-2 px-2.5 py-1.5 text-left text-[18px] leading-snug font-medium text-shadow-grey focus-visible:shadow-[0_0_0_3px_var(--color-spectrum)] focus-visible:outline-none disabled:opacity-45 ${
                  chosen ? "border-clay bg-tint" : wasTried ? "border-dashed border-line bg-white" : "border-line bg-white"
                }`}
              >
                <span className="flex size-12 flex-none items-center justify-center rounded-[12px] bg-tint">
                  <TeachPic pic={c.pic} size={42} />
                </span>
                <span className="min-w-0 flex-1">{c.text}</span>
                {chosen ? (
                  <svg width="22" height="22" viewBox="0 0 14 14" aria-hidden="true" className="flex-none text-clay">
                    <path d="M3 7.4l2.6 2.6L11 4.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : null}
              </button>
            );
          })}
        </div>
        <TranslationLabel text={t.translated} lang={lang} />
        {/* Listen and Next side by side, both 64 px tall. */}
        <div className="mt-auto flex gap-2.5">
          <audio ref={askRef} src={teachAudio(lang, id, "ask")} preload="none" />
          <audio ref={saidRef} src={teachAudio(lang, id, "again")} preload="none" />
          {solved ? null : (
            <Button data-tap="teach-listen" variant="ba" className="flex-1" onClick={toggle} aria-pressed={playing}>
              <PlayIcon playing={playing} />
              {playing ? t.pause : t.listen}
            </Button>
          )}
          {onNext ? (
            <button
              type="button"
              data-tap="ba-next"
              onClick={() => {
                if (!solved && !result) onResult("skipped");
                onNext();
              }}
              className={`${nextButton} flex-1`}
            >
              {t.next}
            </button>
          ) : null}
        </div>
      </Shell>
    </div>
  );
}
