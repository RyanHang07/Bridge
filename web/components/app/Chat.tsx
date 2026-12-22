"use client";

// "Ask about this note" on your side (demo mode). Not a health chatbot: every answer comes
// from the note with its lines, "The note doesn't say" offers Add to questions, diagnosis or
// prognosis gets a kind refusal, and the 911 check runs in code on the question before any answer
// (lib/emergency-keywords.ts). Demo answers are recorded (content/demo/chat.ts) and typing is off.
//
// Moods: the mark rests, smiles once when a question is added, and goes still (rest) while the 911
// card is up. Recorded answers show at once: no pretend thinking, no pretend streaming.

import Link from "next/link";
import { useMemo, useEffect, useRef, useState } from "react";
import { chat } from "@/content/app";
import { chatFor, answerFor, type ChatAnswer } from "@/content/demo/chat";
import type { Pronoun } from "@/content/onboarding";
import { missingLines, noteLines } from "@/content/demo/case1";
import { find911InMessage } from "@/lib/emergency-keywords";
import { TalkingMark, type Mood } from "./TalkingMark";
import { Button, Cite, EmergencyCard } from "./ui";
import { ClinicQuestions, type ClinicProps } from "./Questions";

export type ChatProps = {
  asked: string[];
  /** Ids on the questions-for-the-clinic list now (removed ones aren't). */
  questions: string[];
  missing?: boolean;
  onAsk: (id: string) => void;
  onAdd: (id: string, text: string) => void;
  /** The list itself, under the chat. */
  clinic?: ClinicProps;
  /** A 911 card is already on the page (the note has a 911 line): the chat points to it, never adds a second. */
  pageCard?: boolean;
  /** From onboarding: the questions say he, she or they. */
  pronoun?: Pronoun;
};

/** The note lines behind one sentence, shown right under it so you keep your place in the chat. */
function Lines({ lines, missing }: { lines: number[]; missing?: boolean }) {
  return (
    <div className="mt-2 rounded-xl border border-line bg-paper px-2 py-1.5 font-mono text-[11.5px] leading-[1.5] text-ink">
      {lines.map((n) => (
        <p key={n} data-chat-line={n} className="flex gap-2 rounded bg-[#E6E6FF] px-1.5 [&+&]:mt-0.5">
          <span className="w-5 shrink-0 text-right text-smoky-rose">{n}</span>
          <span className="min-w-0 break-words whitespace-pre-wrap">
            {missing && missingLines.includes(n) ? <span className="text-[#8A4B00]">{chat.notRead}</span> : noteLines[n - 1].text.trim()}
          </span>
        </p>
      ))}
    </div>
  );
}

/** `open`: which sentence has its lines showing. One at a time across the whole thread. */
function Answer({ id, a, missing, added, onAdd, open, setOpen }: { id: string; a: ChatAnswer; missing?: boolean; added: boolean; onAdd: () => void; open: number | null; setOpen: (i: number | null) => void }) {
  const tag = a.kind === "refusal" ? chat.refusalTag : null; // "The note doesn't say" opens its own answer
  return (
    <div data-answer={id} data-kind={a.kind} className="chat-in w-fit max-w-[94%] rounded-[18px] rounded-tl-md bg-tint px-3.5 py-2.5 text-[15px] leading-[1.5] text-shadow-grey">
      {tag ? <p className="mb-1 text-[12.5px] font-semibold text-smoky-rose">{tag}</p> : null}
      {a.rows.map((r, i) => (
        <div key={i} className={i ? "mt-1.5" : ""}>
          {r.text}
          {r.sources.length ? <Cite lines={r.sources} active={open === i} onClick={() => setOpen(open === i ? null : i)} /> : null}
          {open === i ? <Lines lines={r.sources} missing={missing} /> : null}
        </div>
      ))}
      {a.add ? (
        added ? (
          <p role="status" className="mt-2 flex items-center gap-1.5 text-[14px] font-medium text-clay">
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M3 7.4l2.6 2.6L11 4.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {chat.added}
          </p>
        ) : (
          <Button variant="secondary" data-add={id} className="mt-2.5 w-full" onClick={onAdd}>
            {chat.add}
          </Button>
        )
      ) : null}
    </div>
  );
}

export function AskPanel({ asked, questions, missing, onAsk, onAdd, pageCard, pronoun = "she", clinic }: ChatProps) {
  const chatItems = useMemo(() => chatFor(pronoun), [pronoun]);
  const thread = useRef<HTMLOListElement>(null);
  const [mood, setMood] = useState<Mood>("rest");
  const items = asked.map((id) => chatItems.find((i) => i.id === id)!).filter(Boolean);
  // The 911 check runs on every question, in code, before anything else.
  const urgent = items.some((i) => find911InMessage(i.q).length > 0);
  // A few starters before the first question, then up to 3 follow-ups under the latest answer
  // (NN/g: follow-ups help most; a long list of chips is noise).
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState<{ id: string; row: number } | null>(null);
  const unasked = chatItems.filter((i) => !asked.includes(i.id));
  const left = more ? unasked : unasked.slice(0, asked.length ? 3 : 4);

  // Anchor top: one scroll per question, which lands near the top with a sliver of the previous
  // message above it, and the answer below it stays put. Instant under reduced motion.
  const last = asked.at(-1);
  useEffect(() => {
    if (!last) return;
    const el = thread.current?.querySelector<HTMLElement>(`[data-msg="${last}"]`);
    const box = el?.closest<HTMLElement>("[data-scroll], [data-screen]");
    if (!el || !box) return;
    // A 911 question lands on the 911 card, never scrolls it out of view.
    const q = chatItems.find((i) => i.id === last);
    const card = q && find911InMessage(q.q).length ? box.querySelector<HTMLElement>("[data-chat-911], [data-page-911]") : null;
    const target = card ?? el;
    const top = target.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - (card ? 16 : 64);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollTo({ top: Math.max(0, top), behavior: reduce ? "instant" : "smooth" });
    // The chip you tapped is gone, so focus goes to the new answer (its hidden heading).
    el.querySelector<HTMLElement>("[data-answer-heading]")?.focus({ preventScroll: true });
  }, [last, chatItems]);

  // Smile once when a question is added, then back to rest. Never while the 911 card is up.
  const count = questions.length;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const add = (id: string, q: string) => {
    onAdd(id, q);
    if (urgent) return;
    setMood("smile");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMood("rest"), 1600);
  };

  return (
    <section data-chat="" aria-label={chat.title} className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center gap-3">
        <div className="min-w-0">
          <h3 className="text-[16px] font-semibold text-shadow-grey">{chat.title}</h3>
          <p className="text-[12.5px] text-smoky-rose">{chat.recorded}</p>
        </div>
      </div>
      {asked.length === 0 ? <p className="text-[14.5px] leading-snug text-body">{chat.intro}</p> : null}

      {/* Ungated, at the top of the thread, set apart from the mark. */}
      {urgent && pageCard ? (
        <p role="alert" className="sr-only">
          {chat.urgentAbove}
        </p>
      ) : urgent ? (
        <div data-chat-911="" role="alert" className="mt-2">
          <EmergencyCard title={chat.urgentTitle} text={chat.urgentText} call="Call 911" />
        </div>
      ) : null}

      <div role="log" aria-label={chat.title}>
      <ol ref={thread} className="flex flex-col gap-3">
        {items.map((i) => (
          <li key={i.id} data-msg={i.id} className="flex flex-col gap-2">
            <h4 className="sr-only">{chat.you}</h4>
            <p className="ml-auto w-fit max-w-[88%] rounded-[18px] rounded-tr-md bg-shadow-grey px-3.5 py-2.5 text-[15px] leading-snug text-white">{i.q}</p>
            <h4 data-answer-heading="" tabIndex={-1} className="sr-only">Bridge</h4>
            {/* Bridge's face only beside its newest message, still; older ones keep the indent. Only the
                mark by the box at the bottom changes mood. Never near a 911 card: every mark steps out. */}
            <div className="flex items-end gap-2">
              {i.id === last && !urgent ? (
                <span data-talking-mark="" aria-hidden="true" className="mb-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-tint">
                  <TalkingMark mood="rest" size={20} />
                </span>
              ) : (
                <span aria-hidden="true" className="w-8 shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <Answer id={i.id} a={answerFor(i, !!missing)} missing={missing} added={!!i.answer.add && questions.includes(i.id)} onAdd={() => add(i.id, i.answer.add!)} open={open?.id === i.id ? open.row : null} setOpen={(row) => setOpen(row === null ? null : { id: i.id, row })} />
              </div>
            </div>
          </li>
        ))}
      </ol>
      </div>

      {count ? (
        <button
          type="button"
          data-saved=""
          onClick={() => document.getElementById("clinic-questions")?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })}
          className="inline-flex min-h-12 w-fit items-center text-[14px] font-medium text-clay underline underline-offset-4 focus-visible:shadow-[0_0_0_3px_var(--color-spectrum)] focus-visible:outline-none"
        >
          {chat.saved(count)}
        </button>
      ) : null}

      <div>
        <p className="text-[13px] font-semibold text-shadow-grey">{asked.length ? chat.followUps : chat.suggested}</p>
        {left.length ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {left.map((i) => (
              <button
                key={i.id}
                type="button"
                data-ask={i.id}
                onClick={() => onAsk(i.id)}
                className="min-h-12 rounded-full border border-line bg-white px-4 py-2 text-left text-[14.5px] leading-snug text-shadow-grey transition-colors duration-150 hover:border-clay/40 focus-visible:shadow-[0_0_0_3px_var(--color-snow),0_0_0_6px_var(--color-spectrum)] focus-visible:outline-none"
              >
                {i.q}
              </button>
            ))}
            {left.length < unasked.length ? (
              <button type="button" data-more="" onClick={() => setMore(true)} className="min-h-12 rounded-full px-3 text-[14.5px] font-medium text-clay underline underline-offset-4 focus-visible:shadow-[0_0_0_3px_var(--color-spectrum)] focus-visible:outline-none">
                {chat.more(unasked.length - left.length)}
              </button>
            ) : null}
          </div>
        ) : (
          <p className="mt-1 text-[14px] text-body">{chat.allAsked}</p>
        )}
      </div>

      {/* Typing is off in the demo: no greyed-out box (NN/g: a disabled control needs a why and a way on),
          just a plain line that says so and where typing works. */}
      <div className="flex items-end gap-2">
      {/* Where the question box is in own-key mode: Bridge's status mark sits to its left. */}
      {urgent ? null : (
        <span data-talking-mark="" data-ai-status={mood === "smile" ? "added" : "ready"} className="flex size-12 shrink-0 items-center justify-center rounded-full bg-tint">
          <TalkingMark mood={mood} size={30} label={chat.ready} />
        </span>
      )}
      <div data-typing-off="" className="min-w-0 flex-1 rounded-[16px] border border-dashed border-line bg-white px-4 py-2.5">
        <p className="text-[13.5px] leading-snug text-body">{chat.typingOffWhy}</p>
        <div className="min-w-0">
          <Link href={chat.ownKey} className="inline-flex min-h-12 items-center text-[14.5px] font-medium text-clay underline underline-offset-4 focus-visible:shadow-[0_0_0_3px_var(--color-spectrum)] focus-visible:outline-none">
            {chat.typingOff}
          </Link>
          <p className="text-[12.5px] text-smoky-rose">{chat.typingOffHint}</p>
        </div>
      </div>
      </div>
      {clinic ? <ClinicQuestions {...clinic} /> : null}
    </section>
  );
}
