// Small shared pieces for the app screens and the designs board.
// Tokens only (app/globals.css). 48px minimum targets; Bà's buttons are 64px.

import { useId, useState, type ReactNode } from "react";
import { emergency } from "@/content/app";
import { citeText, sourceText } from "@/content/demo/case1";

// Ledge press (motion research #39): buttons sit on a 2px ledge and sink onto it when pressed.
// The hit area never moves: only the painted button does, by 2px, over 150ms.
const ledge =
  "shadow-[0_2px_0_rgba(41,37,38,0.22)] active:translate-y-[2px] active:shadow-none transition-[background-color,border-color,transform,box-shadow] duration-150 ease-[cubic-bezier(0.32,0.94,0.6,1)] motion-reduce:active:translate-y-0";

const ring = "focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_var(--color-snow),0_0_0_6px_var(--color-spectrum)]";

export function Button({
  children,
  variant = "primary",
  className = "",
  ...rest
}: { children: ReactNode; variant?: "primary" | "secondary" | "ba" | "quiet" } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const v = {
    primary: `h-12 rounded-[14px] bg-clay px-5 text-[15px] font-medium text-white hover:bg-clay-dark ${ledge}`,
    secondary: `h-12 rounded-[14px] border border-line bg-white px-5 text-[15px] font-medium text-shadow-grey hover:border-clay/40 ${ledge}`,
    ba: `h-16 rounded-[18px] bg-clay px-6 text-[19px] font-semibold text-white hover:bg-clay-dark ${ledge}`,
    quiet: "h-12 rounded-[14px] px-3 text-[15px] font-medium text-clay underline-offset-4 hover:underline",
  }[variant];
  return (
    <button type="button" className={`inline-flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-55 disabled:shadow-none disabled:active:translate-y-0 ${variant === "quiet" ? "transition-colors" : ""} ${v} ${ring} ${className}`} {...rest}>
      {children}
    </button>
  );
}

/**
 * The way on, in the same place on every caregiver screen: pinned to the bottom, full width on a phone and
 * bottom right on a computer (so nobody has to look for it). `lead` is what must stay in
 * view with it (the 911 card, what's held back). `aside` is anything else you can do here: beside
 * it on a computer, just above on a phone, so only the main button is pinned there.
 */
export function ActionBar({ view, lead, aside, children }: { view: "phone" | "desktop"; lead?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  if (view === "phone")
    return (
      <>
        {aside ? <div className="flex flex-col gap-2.5 px-5 pb-5">{aside}</div> : null}
        <div data-actions="" className="sticky bottom-0 z-10 flex-none border-t border-line bg-snow px-5 py-3 [&>button]:w-full">
          {lead ? <div className="mb-2">{lead}</div> : null}
          {children}
        </div>
      </>
    );
  return (
    <div data-actions="" className="sticky bottom-0 z-10 flex flex-none items-end justify-end gap-3 border-t border-line bg-snow px-7 py-4">
      {lead ? <div className="min-w-0 flex-1">{lead}</div> : null}
      {aside ? <div className="flex min-h-14 flex-wrap items-center justify-end gap-3">{aside}</div> : null}
      <div className="flex-none [&>button]:h-14 [&>button]:min-w-[200px] [&>button]:text-[16px]">{children}</div>
    </div>
  );
}

export function PlayIcon({ playing }: { playing: boolean }) {
  return (
    <svg width="16" height="18" viewBox="0 0 14 16" aria-hidden="true">
      {playing ? <path d="M2 1.5h3.5v13H2zM8.5 1.5H12v13H8.5z" fill="currentColor" /> : <path d="M1 1.5l12 6.5-12 6.5z" fill="currentColor" />}
    </svg>
  );
}

/** "From note, lines 11 to 12" in mono. A button when it can show its line. */
export function SourceLine({ lines, onClick, active, className = "" }: { lines: number[]; onClick?: () => void; active?: boolean; className?: string }) {
  const text = sourceText(lines);
  const base = `font-mono text-[12px] leading-snug ${active ? "text-spectrum" : "text-smoky-rose"} ${className}`;
  if (!onClick) return <p className={base}>{text}</p>;
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={`${base} -mx-1 inline-flex min-h-6 items-center rounded px-1 underline decoration-dotted underline-offset-[3px] hover:text-spectrum ${ring}`}>
      {text}
    </button>
  );
}

/**
 * Inline source after a sentence: "[11–12]". Small to read, but its hit area reaches 48px
 * (the whole sentence row is also clickable). Names the lines in full for screen readers.
 */
export function Cite({ lines, onClick, active, tap }: { lines: number[]; onClick: () => void; active?: boolean; tap?: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-pressed={active}
      data-tap={tap}
      aria-label={`[${citeText(lines)}] ${sourceText(lines)}, show in the note`}
      className={`relative ml-1 inline-flex items-center rounded-md px-1 align-baseline font-mono text-[12px] leading-none whitespace-nowrap transition-colors duration-150 before:absolute before:-inset-x-1 before:-inset-y-4 before:content-[''] ${
        active ? "bg-[#E6E6FF] text-spectrum" : "text-smoky-rose hover:text-spectrum"
      } focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_var(--color-spectrum)]`}
    >
      [{citeText(lines)}]
    </button>
  );
}

export function DemoLabel({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border border-dashed border-smoky-rose/50 px-2.5 py-1 text-[12px] font-medium text-smoky-rose ${className}`}>
      <span className="size-1.5 rounded-full bg-smoky-rose" aria-hidden="true" />
      {text}
    </span>
  );
}

/** Always on Bà's screen, in her language. */
export function TranslationLabel({ text, lang, small }: { text: string; lang: string; small?: boolean }) {
  return (
    <p lang={lang} className={`flex items-start leading-snug text-smoky-rose ${small ? "gap-1.5 text-[12.5px]" : "gap-2 text-[16px]"}`}>
      <svg width="16" height="16" viewBox="0 0 16 16" className="mt-0.5 shrink-0" aria-hidden="true">
        <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M8 7v4.2M8 4.8v.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      {text}
    </p>
  );
}

/** Link to a MedlinePlus page (external). */
export function SourceChip({ label, href }: { label: string; href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex min-h-12 items-center gap-2 rounded-full border border-line bg-white py-1.5 pr-4 pl-1.5 text-[14px] text-shadow-grey hover:border-spectrum/50 ${ring}`}
    >
      <span className="rounded-full bg-[#EEF0FF] px-2 py-1 font-mono text-[11px] text-spectrum">MedlinePlus</span>
      {label}
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="text-smoky-rose">
        <path d="M4 2h6v6M10 2L3 9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="sr-only">(opens MedlinePlus in a new tab)</span>
    </a>
  );
}

/** Confidence on one back-translated line. Low shows why and a plainer option. */
export function Confidence({ level, label }: { level: "high" | "low"; label: string }) {
  return level === "high" ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF3EC] px-2.5 py-1 text-[12px] font-medium text-[#2F6B3F]">
      <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true">
        <path d="M3 7.4l2.6 2.6L11 4.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1DC] px-2.5 py-1 text-[12px] font-medium text-[#8A4B00]">
      <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true">
        <path d="M7 2.2L12.6 12H1.4z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M7 6v2.6M7 10.2v.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      {label}
    </span>
  );
}

/** Text the note didn't give. Never reads as a fact: dashed, hatched, and says who fills it in. */
export function Placeholder({ text, who, why }: { text: string; who: string; why?: string }) {
  return (
    <span className="inline-flex flex-col gap-1">
      <span
        className="inline-flex w-fit items-center rounded-md border border-dashed border-spectrum/60 bg-[#F4F4FF] px-2 py-0.5 font-semibold text-spectrum"
      >
        {text}
      </span>
      <span className="text-[12px] font-medium text-spectrum">
        {who}
        {why ? <span className="font-normal text-smoky-rose"> · {why}</span> : null}
      </span>
    </span>
  );
}

/** A flag for the family: "Check first" (safety) or "Ask the clinic". */
export function FlagRow({ severity, label, issue, line }: { severity: "safety" | "other"; label: string; issue: string; line: number | null }) {
  return (
    <div className={`flex gap-3 rounded-2xl border px-4 py-3 ${severity === "safety" ? "border-[#F0D3B0] bg-[#FFF8EE]" : "border-line bg-white"}`}>
      <span className={`mt-1 size-2 shrink-0 rounded-full ${severity === "safety" ? "bg-[#C77700]" : "bg-smoky-rose"}`} aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-shadow-grey">{label}</p>
        <p className="mt-0.5 text-[14.5px] leading-snug text-body">{issue}</p>
        {line ? <SourceLine lines={[line]} className="mt-1" /> : null}
      </div>
    </div>
  );
}

/** One step of the progress ledger. */
export function Step({ label, detail, state }: { label: string; detail?: string; state: "done" | "active" | "waiting" | "failed" }) {
  const dot = {
    done: <span className="flex size-6 items-center justify-center rounded-full bg-clay text-white"><svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7.4l2.6 2.6L11 4.6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>,
    active: <span className="flex size-6 items-center justify-center rounded-full border-2 border-clay"><span className="size-2 rounded-full bg-clay" /></span>,
    waiting: <span className="size-6 rounded-full border-2 border-line" />,
    failed: <span className="flex size-6 items-center justify-center rounded-full bg-[#8A4B00] text-[13px] font-bold text-white">!</span>,
  }[state];
  return (
    <li className="flex items-center gap-3 py-2.5">
      {dot}
      <span className={`flex-1 text-[15.5px] ${state === "waiting" ? "text-smoky-rose" : "text-shadow-grey"} ${state === "active" ? "font-semibold" : ""}`}>{label}</span>
      {detail ? <span className="text-[13px] text-smoky-rose">{detail}</span> : null}
      <span className="sr-only">{{ done: "done", active: "in progress", waiting: "waiting", failed: "failed" }[state]}</span>
    </li>
  );
}

/**
 * The 911 card. Never gated, never animated, red only here. Icon plus label, always.
 * `small` is for the landing page's phone. `call` adds its one action. The demo never dials: the button says what it would do.
 */
export function EmergencyCard({
  title,
  text,
  lang,
  call,
  big,
  small,
  row,
  say,
  onCall,
}: {
  title: string;
  text: string;
  lang?: string;
  call?: string;
  big?: boolean;
  small?: boolean;
  /** One line: icon, the whole warning, then the call button on the right. Same words, never folded away. */
  row?: boolean;
  /** The word to say to the 911 operator, in English, so they bring an interpreter. */
  say?: { lead: string; word: string; after: string };
  onCall?: () => void;
}) {
  const [tapped, setTapped] = useState(false);
  if (row)
    return (
      <div lang={lang} role="note" className="flex min-h-16 items-center gap-3 rounded-2xl bg-urgent py-2 pr-2 pl-4 text-white">
        <svg width="20" height="20" viewBox="0 0 24 24" className="shrink-0" aria-hidden="true">
          <path
            d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.57 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.6a1 1 0 01-.25 1z"
            fill="currentColor"
          />
        </svg>
        <p className="min-w-0 flex-1 text-[15px] leading-snug">
          <span className="font-semibold">{title}</span> {text}
          {call ? (
            <span lang="en" role="status" className={tapped ? "block text-[13.5px]" : "sr-only"}>
              {tapped ? emergency.demo : ""}
            </span>
          ) : null}
        </p>
        {call ? (
          <button
            type="button"
            onClick={() => {
              setTapped(true);
              onCall?.();
            }}
            className="h-12 shrink-0 rounded-[12px] bg-white px-5 text-[16px] font-semibold text-urgent focus-visible:shadow-[0_0_0_3px_var(--color-urgent),0_0_0_6px_#fff] focus-visible:outline-none"
          >
            {call}
          </button>
        ) : null}
      </div>
    );
  return (
    <div lang={lang} role="note" className={`flex rounded-2xl bg-urgent text-white ${small ? "gap-2.5 px-3.5 py-2.5" : "gap-3 px-4 py-3.5"}`}>
      <svg width={small ? 18 : 22} height={small ? 18 : 22} viewBox="0 0 24 24" className="mt-0.5 shrink-0" aria-hidden="true">
        <path
          d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.57 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.6a1 1 0 01-.25 1z"
          fill="currentColor"
        />
      </svg>
      <div className="min-w-0 flex-1">
        <p className={`${big ? "text-[21px]" : small ? "text-[14px]" : "text-[16px]"} font-semibold`}>{title}</p>
        <p className={`mt-0.5 leading-snug ${big ? "text-[19px]" : small ? "text-[13px]" : "text-[15px]"}`}>{text}</p>
        {say ? (
          <div data-say="" className="mt-3 rounded-[14px] border-2 border-white/70 px-3.5 py-2.5">
            <p className={big ? "text-[17px]" : "text-[14px]"}>{say.lead}</p>
            <p lang="en" className={`font-semibold tracking-wide ${big ? "text-[28px]" : "text-[20px]"}`}>
              “{say.word}”
            </p>
            <p className={`leading-snug ${big ? "text-[17px]" : "text-[14px]"}`}>{say.after}</p>
          </div>
        ) : null}
        {call ? (
          <button
            type="button"
            onClick={() => {
              setTapped(true);
              onCall?.();
            }}
            className={`mt-3 w-full rounded-[14px] bg-white font-semibold text-urgent focus-visible:shadow-[0_0_0_3px_var(--color-urgent),0_0_0_6px_#fff] focus-visible:outline-none ${big ? "h-16 text-[20px]" : "h-12 text-[16px]"}`}
          >
            {call}
          </button>
        ) : null}
        {call ? (
          <p lang="en" role="status" className={tapped ? "mt-2 text-[14px] leading-snug" : "sr-only"}>
            {tapped ? emergency.demo : ""}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/** A labelled segmented switch (radio group). Keyboard: arrows move, like native radios. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  hideLabel,
}: {
  label: string;
  options: readonly { value: T; label: string; lang?: string }[];
  value: T;
  onChange: (v: T) => void;
  hideLabel?: boolean;
}) {
  const name = useId();
  return (
    <fieldset data-switch={label} className="flex items-center gap-2.5 max-md:justify-between">
      <legend className="sr-only">{label}</legend>
      <span aria-hidden="true" className={hideLabel ? "hidden" : "text-[13px] font-medium text-smoky-rose"}>
        {label}
      </span>
      <div className="flex rounded-full border border-line bg-white p-1">
        {options.map((o) => (
          <label
            key={o.value}
            lang={o.lang}
            className={`relative flex h-12 min-w-12 cursor-pointer items-center justify-center rounded-full px-4 text-[14px] font-medium transition-colors max-md:px-3 has-[:focus-visible]:shadow-[0_0_0_2px_var(--color-spectrum)] ${
              value === o.value ? "bg-shadow-grey text-white" : "text-shadow-grey hover:bg-tint"
            }`}
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
