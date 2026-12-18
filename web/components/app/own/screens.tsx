"use client";

// Your side of an own-note run. Same order and gates as the demo, on whatever note you bring.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { approve, progress, split, unreadable } from "@/content/app";
import { own, ownBa, sampleNote } from "@/content/own";
import { MAX_NOTE, NOT_READ, type CheckedCard, type Lang } from "@/lib/own/pipeline";
import { preparePhoto } from "@/lib/own/photo";
import { Countdown, Eyebrow, H, type View } from "../screens/Family";
import { Button, Cite, Confidence, FlagRow, Segmented, SourceLine, Step } from "../ui";
import { cardRows } from "./cardRows";
import { Field, inputClass, Problem } from "./fields";
import type { Own, PhotoIn } from "./useOwn";
import { HearCard } from "./voice";

type P = { o: Own; view: View };

function Head({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  return (
    <div>
      <Eyebrow>{eyebrow}</Eyebrow>
      <div className="mt-1">
        <H>{title}</H>
      </div>
      {body ? <p className="mt-2 text-[15.5px] leading-relaxed text-body">{body}</p> : null}
    </div>
  );
}

/** 911 words found by code, shown as soon as the text is known and on every screen after it. */
function Emergency({ o }: { o: Own }) {
  if (!o.emergency.length) return null;
  return (
    <div role="note" className="rounded-2xl bg-urgent px-4 py-3.5 text-white">
      <p className="text-[16px] font-semibold">{own.results.emergency}</p>
      <ul className="mt-1 flex flex-col gap-0.5 font-mono text-[13px] leading-snug">
        {o.emergency.map((n) => (
          <li key={n}>
            {n}. {o.lines[n - 1].trim()}
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-[15px] leading-snug">{own.results.emergencyText}</p>
    </div>
  );
}

/* ---------- The note ---------- */

export function NoteScreen({ o, view }: P) {
  const t = own.note;
  const n = o.note;
  const [problem, setProblem] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const hasNote = n.mode === "text" ? !!n.text.trim() : n.photos.length > 0;
  const ok = hasNote && !!n.patient.name.trim() && !!n.patient.born.trim() && n.madeUp && !loading;

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setLoading(true);
    setProblem(null);
    const got: PhotoIn[] = [];
    for (const f of [...files].slice(0, 4 - n.photos.length)) {
      try {
        got.push({ ...(await preparePhoto(f)), name: f.name });
      } catch {
        setProblem(t.photoBad);
      }
    }
    o.editNote({ photos: [...n.photos, ...got] });
    setLoading(false);
    if (file.current) file.current.value = "";
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok) return;
        if (n.mode === "text" && n.text.length > MAX_NOTE) return setProblem(t.tooLong);
        o.begin();
      }}
    >
      <Head eyebrow={t.eyebrow} title={t.title} body={t.warning} />
      <Segmented hideLabel label={t.mode.label} options={t.mode.options} value={n.mode} onChange={(mode) => o.editNote({ mode })} />
      {n.mode === "text" ? (
        <div className="flex flex-col gap-2">
          <Field label={t.text} hint={t.textHint}>
            {(p) => <textarea {...p} rows={view === "phone" ? 8 : 11} spellCheck={false} value={n.text} onChange={(e) => o.editNote({ text: e.target.value })} className={`${inputClass} h-auto py-3 font-mono text-[13.5px] leading-[1.55]`} />}
          </Field>
          <Button variant="secondary" className="w-fit" onClick={() => o.editNote({ text: sampleNote.text, patient: { name: sampleNote.name, born: sampleNote.born } })}>
            {t.sample}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" multiple aria-label={t.photo} onChange={(e) => void add(e.target.files)} className="sr-only" tabIndex={-1} />
          <Button variant="secondary" className="w-fit" disabled={loading || n.photos.length >= 4} onClick={() => file.current?.click()}>
            {t.photo}
          </Button>
          <p className="text-[13.5px] leading-snug text-smoky-rose">{t.photoHint}</p>
          {n.photos.length ? (
            <ul className="flex flex-wrap gap-3">
              {n.photos.map((ph, i) => (
                <li key={i} className="w-[120px]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a local photo, never uploaded to Bridge */}
                  <img src={`data:${ph.mime};base64,${ph.data}`} alt={t.page(i + 1)} className="h-[150px] w-full rounded-xl border border-line object-cover" />
                  <Button variant="quiet" className="w-full" aria-label={`${t.remove} ${t.page(i + 1)}`} onClick={() => o.editNote({ photos: n.photos.filter((_, j) => j !== i) })}>
                    {t.remove}
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
      <fieldset className="flex flex-col gap-3">
        <legend className="text-[14.5px] font-semibold text-shadow-grey">{t.who}</legend>
        <p className="text-[13px] leading-snug text-smoky-rose">{t.whoHint}</p>
        <div className={`grid gap-3 ${view === "phone" ? "" : "grid-cols-2"}`}>
          <Field label={t.name}>{(p) => <input {...p} autoComplete="off" maxLength={80} className={inputClass} value={n.patient.name} onChange={(e) => o.editNote({ patient: { ...n.patient, name: e.target.value } })} />}</Field>
          <Field label={t.born}>{(p) => <input {...p} autoComplete="off" maxLength={40} className={inputClass} value={n.patient.born} onChange={(e) => o.editNote({ patient: { ...n.patient, born: e.target.value } })} />}</Field>
        </div>
      </fieldset>
      <Segmented
        label={t.language}
        options={[
          { value: "vi" as Lang, label: "Tiếng Việt", lang: "vi" },
          { value: "es" as Lang, label: "Español", lang: "es" },
        ]}
        value={n.lang}
        onChange={(lang) => o.editNote({ lang })}
      />
      <label className="flex min-h-12 cursor-pointer items-center gap-3 text-[15.5px] text-shadow-grey">
        <input type="checkbox" checked={n.madeUp} onChange={(e) => o.editNote({ madeUp: e.target.checked })} className="size-5 accent-clay focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-spectrum" />
        {t.madeUp}
      </label>
      {problem ? <Problem>{problem}</Problem> : null}
      <Button type="submit" disabled={!ok}>
        {t.start}
      </Button>
    </form>
  );
}

/* ---------- The run ---------- */

export function RunScreen({ o }: P) {
  const t = own.run;
  const now = { read: 0, write: 2, check: 3 }[o.stage];
  const rows = [
    ...(o.note.mode === "photo" ? [{ i: 0, label: t.read, by: o.who!.writer }] : []),
    { i: 1, label: t.find, by: null },
    { i: 2, label: t.write, by: o.who!.writer },
    { i: 3, label: t.check, by: o.who!.checker },
  ];
  return (
    <>
      <Head eyebrow={t.eyebrow} title={t.title} />
      <p className="w-fit rounded-full bg-tint px-3 py-1 text-[12.5px] font-medium text-clay">{t.live}</p>
      <Emergency o={o} />
      <ol aria-live="polite" className="divide-y divide-line rounded-2xl border border-line bg-white px-4">
        {rows.map((r) => (
          <Step key={r.i} label={r.label} detail={r.by ? t.by(r.by) : undefined} state={r.i < now ? "done" : r.i > now ? "waiting" : o.error ? "failed" : "active"} />
        ))}
      </ol>
      {o.error ? (
        <>
          <Problem>
            {t.failed} {own.errors[o.error.kind](o.error.provider)}
          </Problem>
          <Button onClick={o.retry}>{t.retry}</Button>
          <Button variant="secondary" onClick={o.cancel}>
            {t.changeNote}
          </Button>
          {o.error.kind === "key" ? (
            <Button variant="quiet" onClick={o.lock}>
              {t.changeKeys}
            </Button>
          ) : null}
        </>
      ) : (
        <>
          <p className="text-[14px] text-smoky-rose">{t.wait}</p>
          <Button variant="secondary" onClick={o.cancel}>
            {progress.cancel}
          </Button>
        </>
      )}
    </>
  );
}

export function MissingScreen({ o }: P) {
  const t = own.missing;
  return (
    <>
      <Head eyebrow={t.eyebrow} title={t.title} body={t.body} />
      <Emergency o={o} />
      <Problem>{o.missing}</Problem>
      <Button onClick={o.cancel}>{t.retake}</Button>
      <Button variant="secondary" onClick={o.continueMissing}>
        {t.go}
      </Button>
    </>
  );
}

export function WordScreen({ o }: P) {
  const t = own.word;
  const w = o.unclear[o.asked];
  const mark = `[?${w.id}]`;
  const at = o.lines.findIndex((l) => l.includes(mark));
  const [picked, setPicked] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const options = [...w.options.map((x, i) => ({ id: `o${i}`, label: x })), { id: "other", label: t.other }, { id: "cant", label: t.cant }];
  const word = picked === "other" ? typed.trim() : picked === "cant" ? null : (options.find((x) => x.id === picked)?.label ?? "");
  const ready = picked === "cant" || !!word;
  return (
    <>
      <Head eyebrow={t.eyebrow(o.asked + 1, o.unclear.length)} title={t.title} />
      <Emergency o={o} />
      <div>
        <p className="rounded-xl border border-line bg-paper px-3 py-3 font-mono text-[13px] leading-relaxed break-words whitespace-pre-wrap text-ink">
          {(o.lines[at] ?? "").split(/(\[\?\d+\])/).map((bit, i) =>
            bit === mark ? (
              <mark key={i} className="rounded bg-[#E6E6FF] px-1.5 text-spectrum">
                ?
              </mark>
            ) : (
              bit.replace(/^\[\?\d+\]$/, "…")
            ),
          )}
        </p>
        <SourceLine lines={[at + 1]} className="mt-1.5" />
      </div>
      {o.note.photos.length ? (
        <details className="rounded-2xl border border-line bg-white">
          <summary className="flex min-h-12 cursor-pointer items-center px-4 text-[14.5px] font-medium text-shadow-grey">{t.photo}</summary>
          {o.note.photos.map((ph, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- a local photo
            <img key={i} src={`data:${ph.mime};base64,${ph.data}`} alt={own.note.page(i + 1)} className="w-full border-t border-line" />
          ))}
        </details>
      ) : null}
      <div role="radiogroup" aria-label={t.title} className="flex flex-wrap gap-2">
        {options.map((x) => (
          <label key={x.id} className={`relative inline-flex min-h-12 cursor-pointer items-center rounded-full border px-5 text-[16px] has-[:focus-visible]:shadow-[0_0_0_3px_var(--color-spectrum)] ${picked === x.id ? "border-clay bg-clay text-white" : "border-line bg-white text-shadow-grey"}`}>
            <input type="radio" name="word" className="sr-only" checked={picked === x.id} onChange={() => setPicked(x.id)} />
            {x.label}
          </label>
        ))}
      </div>
      {picked === "other" ? <Field label={t.otherLabel}>{(p) => <input {...p} className={inputClass} value={typed} onChange={(e) => setTyped(e.target.value)} />}</Field> : null}
      <p className="text-[14.5px] leading-snug text-body">{picked === "cant" ? t.cantHint : t.microcopy}</p>
      <Button disabled={!ready} onClick={() => o.answer(word)}>
        {!picked ? t.pick : word ? `${t.confirm}: ${word}` : t.confirm}
      </Button>
    </>
  );
}

function Flags({ o }: { o: Own }) {
  if (!o.flags.length) return null;
  const order = [...o.flags].sort((a, b) => Number(b.severity === "safety") - Number(a.severity === "safety"));
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-[13px] font-semibold text-shadow-grey">{own.results.flags}</h3>
      {order.map((f, i) => (
        <FlagRow key={i} severity={f.severity} label={f.severity === "safety" ? split.safety : split.question} issue={f.issue} line={f.line} />
      ))}
    </section>
  );
}

export function StoppedScreen({ o }: P) {
  const t = own.stopped;
  return (
    <>
      <Head eyebrow={t.eyebrow} title={t.title} body={t.body} />
      <Emergency o={o} />
      {!o.output?.doc_check.is_medical_note ? <Problem>{t.notNote}</Problem> : o.flags.length ? null : <Problem>{t.none}</Problem>}
      <Flags o={o} />
      <Button onClick={() => o.go("note")}>{own.run.changeNote}</Button>
    </>
  );
}

/* ---------- Results ---------- */

export function ResultsScreen({ o, view }: P) {
  const [sel, setSel] = useState<{ row?: number; line?: number }>({});
  const box = useRef<HTMLDivElement>(null);
  const lit = sel.row !== undefined ? o.summary[sel.row].sources : sel.line !== undefined ? [sel.line] : [];
  const rowLit = (i: number) => sel.row === i || (sel.line !== undefined && o.summary[i].sources.includes(sel.line));

  // A source shows its line; a line shows the sentences that used it.
  useEffect(() => {
    const to = sel.row !== undefined ? '[data-line][aria-pressed="true"]' : sel.line !== undefined ? '[data-row][data-lit="true"]' : null;
    if (to) box.current?.querySelector(to)?.scrollIntoView({ block: "center" });
  }, [sel]);

  const summary = (
    <ul className="rounded-[22px] border border-line bg-white px-5 py-3">
      {o.summary.map((r, i) => (
        <li key={i} data-row="" data-lit={rowLit(i)} onClick={() => setSel({ row: i })} className={`-mx-2 cursor-pointer rounded-lg px-2 py-1.5 text-[15.5px] leading-[1.55] text-shadow-grey ${rowLit(i) ? "bg-[#F1F1FF]" : "hover:bg-[#FAF6F3]"}`}>
          {r.unread ? (
            <>
              <span className="font-semibold text-[#8A4B00]">{own.results.unread}</span>
              {r.sources
                .map((n) => o.lines[n - 1].trim())
                .filter((l) => !l.includes(NOT_READ))
                .map((l, j) => (
                  <span key={j}>
                    {" "}
                    {unreadable.stillReadable}: &ldquo;{l}&rdquo;
                  </span>
                ))}
            </>
          ) : (
            r.text
          )}
          <Cite lines={r.sources} active={rowLit(i)} onClick={() => setSel({ row: i })} />
        </li>
      ))}
    </ul>
  );
  const note = (
    <section aria-label={split.note} className="rounded-2xl border border-line bg-paper px-2 py-2 font-mono text-[12px] leading-[1.5] text-ink">
      <p className="px-2 pb-2 font-sans text-[12.5px] text-smoky-rose">{split.noteHint}</p>
      {o.lines.map((l, i) =>
        l.trim() ? (
          <button
            key={i}
            type="button"
            data-line={i + 1}
            aria-pressed={lit.includes(i + 1)}
            onClick={() => setSel({ line: i + 1 })}
            className={`flex min-h-7 w-full items-start gap-2 rounded px-2 text-left focus-visible:shadow-[inset_0_0_0_2px_var(--color-spectrum)] focus-visible:outline-none ${lit.includes(i + 1) ? "bg-[#E6E6FF]" : "hover:bg-[#F1ECE4]"}`}
          >
            <span className="w-5 shrink-0 text-right text-smoky-rose">{i + 1}</span>
            <span className="min-w-0 break-words whitespace-pre-wrap">
              {l.split(NOT_READ).flatMap((bit, j) =>
                j
                  ? [
                      <span key={j} className="rounded border border-dashed border-[#8A4B00]/60 px-1.5 text-[#8A4B00]">
                        {unreadable.notRead}
                      </span>,
                      bit,
                    ]
                  : [bit],
              )}
            </span>
          </button>
        ) : (
          <div key={i} className="h-3" />
        ),
      )}
    </section>
  );
  return (
    <div ref={box} className="flex flex-col gap-4">
      <Head eyebrow={own.results.subtitle} title={own.results.title} />
      <Emergency o={o} />
      <div className={view === "desktop" ? "grid grid-cols-2 items-start gap-6" : "flex flex-col gap-4"}>
        <div className="flex min-w-0 flex-col gap-4">
          {o.summary.length ? summary : null}
          <Flags o={o} />
        </div>
        <div className="min-w-0">{note}</div>
      </div>
      {o.cards.length ? (
        <Button onClick={() => o.go("check")}>{own.results.next}</Button>
      ) : (
        <>
          <p className="text-[14.5px] text-body">{own.results.none}</p>
          <Button variant="secondary" onClick={o.again}>
            {own.approve.again}
          </Button>
        </>
      )}
    </div>
  );
}

/* ---------- Check every card ---------- */

function Words({ title, rows, change }: { title: string; rows: { label?: string; text: string }[]; change?: string }) {
  return (
    <div className="mt-0.5 text-[16px] leading-snug text-shadow-grey">
      {change ? <p className="mb-0.5 text-[13px] font-semibold text-spectrum">{change}</p> : null}
      <p className="font-semibold">{title}</p>
      {rows.map((r, i) => (
        <p key={i}>
          {r.label ? <b className="font-semibold">{r.label}: </b> : null}
          {r.text}
        </p>
      ))}
    </div>
  );
}

export function CheckScreen({ o, view }: P) {
  const t = own.check;
  const lang = o.note.lang;
  const left = o.cards.filter((c, i) => !c.hold && o.verdicts[i] === undefined).length;
  const { writer, checker } = o.who!;
  const small = "text-[12px] font-medium text-smoky-rose";
  return (
    <>
      <div>
        <Head eyebrow={t.eyebrow} title={t.title} body={t.body} />
        {writer === checker ? null : <p className="mt-1 font-mono text-[12px] text-smoky-rose">{t.two(writer, checker)}</p>}
      </div>
      <Emergency o={o} />
      {writer === checker ? <Problem>{t.one(writer)}</Problem> : null}
      <ol className="flex flex-col gap-3">
        {o.cards.map((c, i) => {
          const v = o.verdicts[i];
          const held = !!c.hold || v === false;
          const change = c.card.type === "medicine" && c.card.change !== "none" ? c.card.change : null;
          const cited = c.card.sources.filter((n) => n >= 1 && n <= o.lines.length);
          return (
            <li key={i} className={`rounded-2xl border bg-white ${held || c.warnings.length ? "border-[#F0D3B0]" : "border-line"}`}>
              <div className={`grid gap-3 px-4 py-3.5 ${view === "phone" ? "" : "grid-cols-2 gap-6"}`}>
                <div lang={lang}>
                  <p className={small}>{t.original[lang]}</p>
                  <Words title={c.text.title} rows={cardRows(c, lang)} change={change ? ownBa[lang].change[change] : undefined} />
                </div>
                <div>
                  <p className={small}>{t.back}</p>
                  {c.back ? <Words title={c.back.title} rows={cardRows(c, lang, c.back)} change={change ? t.change[change] : undefined} /> : <p className="mt-0.5 text-[15px] text-body">{t.noBack}</p>}
                </div>
              </div>
              {cited.length ? (
                <div className="mx-4 rounded-xl bg-paper px-3 py-2.5">
                  <p className={small}>{t.note}</p>
                  {cited.map((n) => (
                    <p key={n} className="font-mono text-[12.5px] leading-[1.55] break-words text-ink">
                      <span className="text-smoky-rose">{n}</span> {o.lines[n - 1].trim()}
                    </p>
                  ))}
                </div>
              ) : null}
              {c.warnings.map((w, j) => (
                <p key={j} className="mx-4 mt-2.5 text-[14px] leading-snug text-[#8A4B00]">
                  {t.warning(w)}
                </p>
              ))}
              {c.hold ? null : <HearCard o={o} c={c} />}
              <div className="flex flex-wrap items-center gap-2 px-4 py-3.5">
                {c.hold ? (
                  <>
                    <Confidence level="low" label={t.held} />
                    <span className="text-[14px] leading-snug text-body">{t.hold[c.hold]}</span>
                  </>
                ) : (
                  <>
                    <Button variant={v === true ? "primary" : "secondary"} aria-pressed={v === true} aria-label={`${t.yes}: ${c.text.title}`} onClick={() => o.decide(i, true)}>
                      {t.yes}
                    </Button>
                    <Button variant={v === false ? "primary" : "secondary"} aria-pressed={v === false} aria-label={`${t.no}: ${c.text.title}`} onClick={() => o.decide(i, false)}>
                      {t.no}
                    </Button>
                    {v === false ? <span className="text-[14px] leading-snug text-body">{t.saidNo}</span> : null}
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <Button disabled={left > 0} onClick={() => o.go("approve")}>
        {left ? t.left(left) : t.next}
      </Button>
    </>
  );
}

/* ---------- Approve ---------- */

function List({ title, children, held }: { title: string; children: ReactNode; held?: boolean }) {
  return (
    <section className={`rounded-2xl border px-4 py-3 ${held ? "border-dashed border-spectrum/60 bg-[#F4F4FF]" : "border-line bg-white"}`}>
      <h3 className={`text-[13px] font-semibold ${held ? "text-spectrum" : "text-smoky-rose"}`}>{title}</h3>
      <ul className="text-[15.5px] text-shadow-grey">{children}</ul>
    </section>
  );
}

export function OwnApproveScreen({ o, onSeeTheirs }: P & { onSeeTheirs?: () => void }) {
  const t = own.approve;
  const held = o.cards.filter((c) => !o.ready.includes(c));
  const english = (c: CheckedCard) => c.back?.title ?? c.text.title;
  return (
    <>
      <Head
        eyebrow={approve.eyebrow}
        title={o.share === "shared" ? approve.sharedTitle : o.share === "undo" ? approve.undoTitle : approve.title}
        body={o.share === "shared" ? t.sharedBody : o.share === "idle" ? approve.body : undefined}
      />
      {o.share === "undo" ? (
        <>
          <Countdown endsAt={o.endsAt} />
          <Button variant="secondary" onClick={o.undo}>
            {approve.undo}
          </Button>
        </>
      ) : null}
      <Emergency o={o} />
      {o.ready.length ? (
        <List title={approve.ready}>
          {o.ready.map((c, i) => (
            <li key={i} className="py-1">
              {english(c)}
            </li>
          ))}
        </List>
      ) : (
        <Problem>{t.none}</Problem>
      )}
      {held.length ? (
        <List held title={t.held}>
          {held.map((c, i) => (
            <li key={i} className="py-1">
              {english(c)}
              <span className="block text-[14px] leading-snug text-body">{c.hold ? own.check.hold[c.hold] : own.check.saidNo}</span>
            </li>
          ))}
        </List>
      ) : null}
      {o.share === "idle" ? (
        <>
          {o.ready.length ? <Button onClick={o.approve}>{t.button(o.ready.length)}</Button> : null}
          <Button variant="secondary" onClick={() => o.go("check")}>
            {t.back}
          </Button>
        </>
      ) : null}
      {o.share === "shared" && onSeeTheirs ? <Button onClick={onSeeTheirs}>{approve.seeTheirs}</Button> : null}
      {o.share === "shared" || (o.share === "idle" && !o.ready.length) ? (
        <Button variant="secondary" onClick={o.again}>
          {t.again}
        </Button>
      ) : null}
    </>
  );
}
