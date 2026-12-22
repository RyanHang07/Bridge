"use client";

// Questions for the clinic. They start from the flags and the chat's adds; each one can be
// edited, removed and restored. Nothing here is sent anywhere: it's a list to take to the visit.

import { useId, useState } from "react";
import { clinic as copy } from "@/content/app";
import type { Question } from "@/content/demo/questions";
import { Button } from "./ui";

export type ClinicProps = {
  active: Question[];
  removed: Question[];
  onEdit: (id: string, text: string) => void;
  onRemove: (id: string) => void;
  onRestore: (id: string) => void;
};

const ring = "focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_var(--color-snow),0_0_0_6px_var(--color-spectrum)]";

function Row({ q, onEdit, onRemove }: { q: Question; onEdit: (t: string) => void; onRemove: () => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(q.text);
  const id = useId();
  return (
    <li data-question={q.id} className="chat-in rounded-2xl border border-line bg-white px-4 py-3">
      <p className="text-[12px] font-medium text-smoky-rose">
        {copy.from[q.from]}
        {q.lines.length ? <span className="font-mono"> · {copy.line(q.lines)}</span> : null}
      </p>
      {editing ? (
        <div className="mt-1.5 flex flex-col gap-2">
          <label htmlFor={id} className="sr-only">
            {copy.label(q.text)}
          </label>
          <textarea
            id={id}
            autoFocus
            rows={3}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className={`w-full rounded-[12px] border border-line px-3 py-2 text-[15px] leading-snug text-shadow-grey ${ring}`}
          />
          <div className="flex gap-2">
            <Button
              onClick={() => {
                if (draft.trim()) onEdit(draft.trim());
                setEditing(false);
              }}
            >
              {copy.save}
            </Button>
            <Button
              variant="quiet"
              onClick={() => {
                setDraft(q.text);
                setEditing(false);
              }}
            >
              {copy.cancel}
            </Button>
          </div>
        </div>
      ) : (
        <p className="mt-1 text-[15.5px] leading-snug text-shadow-grey">{q.text}</p>
      )}
      {q.byHand ? <p className="mt-1.5 text-[13px] leading-snug text-[#8A4B00]">{copy.byHand}</p> : null}
      {editing ? null : (
        <div className="mt-1 flex gap-1">
          <Button variant="quiet" className="-ml-3" aria-label={`${copy.edit}: ${q.text}`} onClick={() => setEditing(true)}>
            {copy.edit}
          </Button>
          <Button variant="quiet" aria-label={`${copy.remove}: ${q.text}`} onClick={onRemove}>
            {copy.remove}
          </Button>
        </div>
      )}
    </li>
  );
}

export function ClinicQuestions({ active, removed, onEdit, onRemove, onRestore }: ClinicProps) {
  return (
    <section id="clinic-questions" data-clinic="" aria-labelledby="clinic-title" className="mt-3 scroll-mt-4 border-t border-line pt-5">
      <h3 id="clinic-title" className="text-[16px] font-semibold text-shadow-grey">
        {copy.title} <span className="font-normal text-smoky-rose">({active.length})</span>
      </h3>
      <p className="mt-0.5 text-[14px] leading-snug text-body">{copy.body}</p>
      {active.length ? (
        <ol className="mt-3 flex flex-col gap-2.5">
          {active.map((q) => (
            <Row key={q.id} q={q} onEdit={(t) => onEdit(q.id, t)} onRemove={() => onRemove(q.id)} />
          ))}
        </ol>
      ) : (
        <p className="mt-3 text-[14px] text-body">{copy.empty}</p>
      )}
      {removed.length ? (
        <details className="mt-3">
          <summary className={`inline-flex min-h-12 cursor-pointer items-center rounded-lg text-[14px] font-medium text-shadow-grey ${ring}`}>{copy.removed(removed.length)}</summary>
          <ul className="flex flex-col gap-2">
            {removed.map((q) => (
              <li key={q.id} data-removed={q.id} className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-line px-4 py-2">
                <span className="min-w-0 text-[14px] leading-snug text-body line-through decoration-smoky-rose/60">{q.text}</span>
                <Button variant="secondary" aria-label={`${copy.restore}: ${q.text}`} onClick={() => onRestore(q.id)}>
                  {copy.restore}
                </Button>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
