"use client";

// Your side: the family update and the questions for the next visit. You see the exact text that
// gets copied. Copy and Share are your own actions; Bridge never sends anything. Each box scrolls on its own, so the page never gets long.

import { useId, useState, useSyncExternalStore } from "react";
import { familyUpdate as t } from "@/content/app";
import type { Question } from "@/content/demo/questions";
import { Button } from "./ui";

type Copy = "idle" | "copied" | "failed";

function useCopy() {
  const [state, setState] = useState<Copy>("idle");
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
  };
  return { state, copy };
}

const noop = () => () => {};
/** The system share sheet, where the browser has one (most phones, some desktops). */
const useCanShare = () => useSyncExternalStore(noop, () => typeof navigator.share === "function", () => false);

const scroll = "min-h-0 overflow-y-auto focus-visible:shadow-[inset_0_0_0_2px_var(--color-spectrum)] focus-visible:outline-none";

function Box({ id, title, body, fill, children, actions, status }: { id: string; title: string; body: string; fill?: string; children: React.ReactNode; actions: React.ReactNode; status: string }) {
  return (
    <section aria-labelledby={id} className={`flex flex-col overflow-hidden rounded-[22px] border border-line bg-white ${fill ?? ""}`}>
      <div className="flex-none border-b border-line px-4 py-3">
        <h3 id={id} className="text-[15px] font-semibold text-shadow-grey">
          {title}
        </h3>
        <p className="mt-0.5 text-[13.5px] leading-snug text-body">{body}</p>
      </div>
      <div data-scroll="" tabIndex={0} className={`${scroll} ${fill ? "flex-1" : "max-h-[320px]"} px-4 py-3`}>
        {children}
      </div>
      <div className="flex flex-none flex-wrap items-center gap-2 border-t border-line px-4 py-3">
        {actions}
        <p role="status" className="min-w-0 text-[13.5px] leading-snug text-body">
          {status}
        </p>
      </div>
    </section>
  );
}

export function UpdateBox({ text, fill }: { text: string; fill?: string }) {
  const id = useId();
  const { state, copy } = useCopy();
  const canShare = useCanShare();
  return (
    <Box
      id={id}
      title={t.title}
      body={t.body}
      fill={fill}
      status={state === "copied" ? t.copied : state === "failed" ? t.failed : ""}
      actions={
        <>
          <Button data-copy-update="" onClick={() => copy(text)}>
            {t.copy}
          </Button>
          {canShare ? (
            <Button variant="secondary" onClick={() => navigator.share({ text }).catch(() => {})}>
              {t.share}
            </Button>
          ) : null}
        </>
      }
    >
      {/* The message as it will read in the chat: one bubble, plain text, exactly what's copied. */}
      <p data-update-text="" className="rounded-[18px] rounded-bl-md bg-[#F1ECE4] px-4 py-3 text-[14.5px] leading-[1.55] whitespace-pre-wrap text-shadow-grey select-text">
        {text}
      </p>
    </Box>
  );
}

export function QuestionsBox({ questions, text, fill }: { questions: Question[]; text: string; fill?: string }) {
  const id = useId();
  const { state, copy } = useCopy();
  const q = t.questions;
  return (
    <Box
      id={id}
      title={`${q.title} (${questions.length})`}
      body={q.body}
      fill={fill}
      status={state === "copied" ? q.copied : state === "failed" ? t.failed : ""}
      actions={
        questions.length ? (
          <Button data-copy-questions="" variant="secondary" onClick={() => copy(text)}>
            {q.copy}
          </Button>
        ) : null
      }
    >
      {questions.length ? (
        <ol data-saved-questions="" className="flex list-decimal flex-col gap-2 pl-5 text-[15px] leading-snug text-shadow-grey marker:text-smoky-rose">
          {questions.map((x) => (
            <li key={x.id}>{x.text}</li>
          ))}
        </ol>
      ) : (
        <p className="text-[15px] text-body">{q.empty}</p>
      )}
    </Box>
  );
}
