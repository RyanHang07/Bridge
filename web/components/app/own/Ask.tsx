"use client";

// "Ask about this note", live from your own key. Same rules as the demo chat (Chat.tsx): answers
// only from the note with their lines, "The note doesn't say" and refusals offer Add to questions, and the
// 911 check runs on the question in code before any AI. Different here: typing is on, and each answer is
// checked in code before it shows (lib/own/ask.ts), so it appears whole, never streamed. The mark thinks
// while it waits (a real wait on the provider, never a pretend one).

import { useEffect, useId, useRef, useState } from "react";
import { chat } from "@/content/app";
import { own, providerName } from "@/content/own";
import { questionsText } from "@/content/demo/update";
import { MAX_QUESTION } from "@/lib/own/ask";
import { QuestionsBox } from "../FamilyUpdate";
import { TalkingMark } from "../TalkingMark";
import { Button, Cite, EmergencyCard } from "../ui";
import type { Own, Turn } from "./useOwn";

const t = own.ask;

function Lines({ o, lines }: { o: Own; lines: number[] }) {
  return (
    <div className="mt-2 rounded-xl border border-line bg-paper px-2 py-1.5 font-mono text-[11.5px] leading-[1.5] text-ink">
      {lines.map((n) => (
        <p key={n} data-chat-line={n} className="flex gap-2 rounded bg-[#E6E6FF] px-1.5 [&+&]:mt-0.5">
          <span className="w-5 shrink-0 text-right text-smoky-rose">{n}</span>
          <span className="min-w-0 break-words whitespace-pre-wrap">{o.lines[n - 1].trim()}</span>
        </p>
      ))}
    </div>
  );
}

function Reply({ o, turn, open, setOpen }: { o: Own; turn: Turn; open: number | null; setOpen: (row: number | null) => void }) {
  const bubble = "chat-in w-fit max-w-[94%] rounded-[18px] rounded-tl-md bg-tint px-3.5 py-2.5 text-[15px] leading-[1.5] text-shadow-grey";
  if (turn.state === "waiting") return <p className="text-[14px] text-body">{t.waiting(o.who!.writer)}</p>;
  if (turn.state === "error") return <p className="rounded-xl border border-line bg-white px-3.5 py-2.5 text-[14.5px] text-body">{own.errors[turn.error.kind](turn.error.provider)}</p>;
  // A failed check: the answer is never shown, only that it couldn't be checked, and why.
  if (turn.state === "failed")
    return (
      <div data-kind="unchecked" className={bubble}>
        <p>{t.failed}</p>
        <p className="mt-1 text-[13px] text-smoky-rose">{t.failedWhy[turn.why]}</p>
      </div>
    );
  const a = turn.answer;
  const add = a.kind === "answer" ? null : (a.add ?? turn.q);
  const added = !!add && o.clinic.includes(add);
  return (
    <div data-kind={a.kind} className={bubble}>
      {a.kind === "refusal" ? <p className="mb-1 text-[12.5px] font-semibold text-smoky-rose">{chat.refusalTag}</p> : null}
      {a.rows.map((r, i) => (
        <div key={i} className={i ? "mt-1.5" : ""}>
          {r.text}
          {r.sources.length ? <Cite lines={r.sources} active={open === i} onClick={() => setOpen(open === i ? null : i)} /> : null}
          {open === i ? <Lines o={o} lines={r.sources} /> : null}
        </div>
      ))}
      {add ? (
        added ? (
          <p role="status" className="mt-2 text-[14px] font-medium text-clay">
            {chat.added}
          </p>
        ) : (
          <Button variant="secondary" data-add="" className="mt-2.5 w-full" onClick={() => o.addQuestion(add)}>
            {chat.add}
          </Button>
        )
      ) : null}
    </div>
  );
}

export function OwnAsk({ o }: { o: Own }) {
  const id = useId();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<{ id: number; row: number } | null>(null);
  const thread = useRef<HTMLOListElement>(null);
  const waiting = o.thread.some((x) => x.state === "waiting");
  const urgent = o.thread.some((x) => x.urgent);
  const pageCard = o.emergency.length > 0;
  const tooLong = q.length > MAX_QUESTION;

  // The newest question lands near the top of its box; a 911 question lands on the 911 card instead.
  const last = o.thread.at(-1);
  // Where Bridge's face sits: on the wait while it thinks, else on its newest real message. If a wait
  // fails (a provider error) or is stopped, it falls back to the last message Bridge actually sent.
  const face = o.thread.findLast((x) => x.state !== "error")?.id;
  useEffect(() => {
    if (!last) return;
    const box = thread.current?.closest<HTMLElement>("[data-scroll], [data-screen]");
    const el = thread.current?.querySelector<HTMLElement>(`[data-msg="${last.id}"]`);
    // On desktop the note's 911 card is outside this box and always in view, so only the thread scrolls.
    const card = last.urgent && box ? box.querySelector<HTMLElement>("[data-own-911], [data-chat-911]") : null;
    const to = card ?? el;
    if (!box || !to) return;
    const top = to.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - (card ? 16 : 64);
    box.scrollTo({ top: Math.max(0, top), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [last?.id, last?.urgent]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = () => {
    const text = q.trim();
    if (!text || tooLong || waiting) return;
    setQ("");
    void o.askQuestion(text);
  };

  const questions = o.clinic.map((text, i) => ({ id: String(i), text, lines: [], from: "chat" as const }));

  return (
    <section data-own-chat="" aria-labelledby={`${id}-h`} className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center gap-3">
        <div className="min-w-0">
          <h3 id={`${id}-h`} className="text-[16px] font-semibold text-shadow-grey">
            {chat.title}
          </h3>
          <p className="text-[12.5px] text-smoky-rose">{o.who ? t.by(providerName[o.who.writer]) : null}</p>
        </div>
      </div>
      {o.thread.length === 0 ? <p className="text-[14.5px] leading-snug text-body">{t.intro}</p> : null}

      {urgent && pageCard ? (
        <p role="alert" className="sr-only">
          {t.urgent}
        </p>
      ) : urgent ? (
        <div data-chat-911="" role="alert">
          <EmergencyCard title={t.urgentTitle} text={t.urgentText} />
        </div>
      ) : null}

      <div role="log" aria-label={chat.title} aria-busy={waiting}>
        <ol ref={thread} className="flex flex-col gap-3">
          {o.thread.map((x) => (
            <li key={x.id} data-msg={x.id} data-state={x.state} className="flex flex-col gap-2">
              <h4 className="sr-only">{chat.you}</h4>
              <p className="ml-auto w-fit max-w-[88%] rounded-[18px] rounded-tr-md bg-shadow-grey px-3.5 py-2.5 text-[15px] leading-snug break-words text-white">{x.q}</p>
              <h4 className="sr-only">Bridge</h4>
              {/* Bridge's face only beside its newest message (or the wait), like a chat app; older ones keep
                  the indent so bubbles line up. Still: only the mark by the question box moves. Never near a
                  911 card: every mark steps out while one is up. */}
              <div className="flex items-end gap-2">
                {x.id === face && !urgent ? (
                  <span data-talking-mark="" aria-hidden="true" className="mb-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-tint">
                    <TalkingMark mood="rest" size={20} />
                  </span>
                ) : (
                  <span aria-hidden="true" className="w-8 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <Reply o={o} turn={x} open={open?.id === x.id ? open.row : null} setOpen={(row) => setOpen(row === null ? null : { id: x.id, row })} />
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="flex flex-col gap-2"
      >
        <label htmlFor={`${id}-q`} className="text-[13px] font-semibold text-shadow-grey">
          {t.label}
        </label>
        <div className="flex items-end gap-2">
          {/* What Bridge is doing: thinking while the provider answers, resting otherwise. */}
          {urgent ? null : (
            <span data-talking-mark="" data-ai-status={waiting ? "thinking" : "ready"} className="flex size-12 shrink-0 items-center justify-center rounded-full bg-tint">
              <TalkingMark mood={waiting ? "thinking" : "rest"} size={30} label={waiting ? t.thinking : t.ready} />
            </span>
          )}
        <textarea
          id={`${id}-q`}
          data-ask-input=""
          rows={2}
          value={q}
          placeholder={t.placeholder}
          aria-invalid={tooLong}
          aria-describedby={tooLong ? `${id}-long` : undefined}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
          className="min-h-12 min-w-0 flex-1 resize-none rounded-[14px] border border-line bg-white px-3.5 py-2.5 text-[16px] leading-snug text-shadow-grey placeholder:text-smoky-rose focus-visible:border-spectrum focus-visible:shadow-[0_0_0_3px_var(--color-spectrum)]/30 focus-visible:outline-none"
        />
          {waiting ? (
            <Button type="button" variant="secondary" className="shrink-0" onClick={o.stopAsk}>
              {t.cancel}
            </Button>
          ) : (
            <Button type="submit" data-ask-send="" className="shrink-0" disabled={!q.trim() || tooLong}>
              {t.send}
            </Button>
          )}
        </div>
        {tooLong ? (
          <p id={`${id}-long`} className="text-[13px] text-[#8A4B00]">
            {t.long(MAX_QUESTION)}
          </p>
        ) : null}
        <p className="text-[12.5px] leading-snug text-smoky-rose">{t.footer}</p>
      </form>

      {o.clinic.length ? <QuestionsBox questions={questions} text={questionsText(questions, t.heading)} /> : null}
    </section>
  );
}
