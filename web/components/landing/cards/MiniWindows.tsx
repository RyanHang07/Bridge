"use client";

import { useState } from "react";
import { AudioPill } from "@/components/ui/AudioPill";
import { type CardId, mini } from "@/content/cards";
import { process as story } from "@/content/process";

// The live UI fragments inside each opened card. Case 1 facts only.

const frame = "flex h-full flex-col max-md:[&>.mt-auto]:mt-6 rounded-[20px] border border-line bg-snow p-4 shadow-[0_24px_50px_-30px_rgba(41,37,38,0.45)]";

function Readers() {
  return (
    <div className={frame}>
      <p className="text-[12.5px] text-smoky-rose">{mini.labels.family}</p>
      <p className="mt-1.5 text-[15px] leading-snug text-shadow-grey">{mini.family.line}</p>
      <p className="mt-1.5 font-mono text-[11.5px] text-smoky-rose">{mini.family.source}</p>
      <div className="my-4 flex items-center gap-2 text-[11.5px] text-smoky-rose">
        <span className="h-px flex-1 bg-line" />
        {mini.labels.sameNote}
        <span className="h-px flex-1 bg-line" />
      </div>
      <p className="text-[12.5px] text-smoky-rose" lang="vi">
        {mini.ba.eyebrow}
      </p>
      <p className="mt-1.5 text-[16px] leading-snug font-medium text-shadow-grey" lang="vi">
        {mini.ba.line}
      </p>
      <p className="mt-auto text-[11.5px] leading-snug text-smoky-rose" lang="vi">
        {mini.languages.vi.notice}
      </p>
    </div>
  );
}

function BaCard() {
  const vi = mini.languages.vi;
  return (
    <div className={frame} lang="vi">
      <p className="text-[13px] text-smoky-rose">{mini.ba.eyebrow}</p>
      <p className="mt-0.5 text-[21px] leading-tight font-semibold text-shadow-grey">{mini.ba.title}</p>
      <p className="mt-3 rounded-2xl border border-line bg-white px-4 py-3 text-[17px] leading-[1.45] text-shadow-grey">{vi.line}</p>
      <p className="mt-2 text-[12px] leading-snug text-smoky-rose">{vi.notice}</p>
      <AudioPill src={vi.audio} play={vi.play} pause={vi.pause} lang="vi" label={mini.labels.baAudio} />
    </div>
  );
}

function Languages() {
  const [lang, setLang] = useState<"vi" | "es">("vi");
  const l = mini.languages[lang];
  return (
    <div className={frame}>
      <div role="group" aria-label={mini.labels.cardLanguage} className="flex gap-1 rounded-full bg-tint p-1">
        {(["vi", "es"] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={lang === k}
            onClick={() => setLang(k)}
            className="min-h-10 flex-1 rounded-full text-[14px] font-medium text-smoky-rose aria-pressed:bg-snow aria-pressed:text-shadow-grey aria-pressed:shadow-sm focus-visible:shadow-[0_0_0_2px_var(--color-spectrum)] focus-visible:outline-none"
          >
            {mini.languages[k].label}
          </button>
        ))}
      </div>
      <p lang={lang} className="mt-3 text-[17px] leading-[1.45] font-medium text-shadow-grey">
        {l.line}
      </p>
      <p lang={lang} className="mt-1.5 text-[11.5px] leading-snug text-smoky-rose">
        {l.notice}
      </p>
      <div className="mt-3 rounded-xl bg-tint/70 px-3 py-2.5">
        <p className="text-[11.5px] text-smoky-rose">{mini.languages.backLabel}</p>
        <p className="mt-0.5 text-[14px] leading-snug text-shadow-grey">{mini.languages.back}</p>
      </div>
      <AudioPill key={lang} src={l.audio} play={l.play} pause={l.pause} lang={lang} label={mini.labels.audio(l.label)} />
    </div>
  );
}

function Sources() {
  return (
    <div className={frame}>
      <p className="text-[12.5px] text-smoky-rose">{mini.labels.summaryLine}</p>
      <p className="mt-1.5 rounded-lg bg-spectrum/10 px-2 py-1.5 text-[15px] leading-snug text-shadow-grey">{mini.family.line}</p>
      <p className="mt-1.5 font-mono text-[11.5px] text-spectrum">{mini.family.source}</p>
      <p className="mt-4 text-[12.5px] text-smoky-rose">{mini.labels.theNote}</p>
      <ol className="mt-1.5 rounded-lg bg-paper px-2 py-2 font-mono text-[10.5px] leading-[1.6] text-ink">
        {mini.sourceNote.map((l) => {
          const hit = mini.family.lines.includes(l.n);
          return (
            <li key={l.n} className={`flex gap-2 rounded px-1 whitespace-pre ${hit ? "bg-spectrum/15 text-shadow-grey" : "opacity-60"}`}>
              <span className="w-4 shrink-0 text-right text-smoky-rose">{l.n}</span>
              <span className="truncate">{l.text}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Urgent() {
  return (
    <div className={frame}>
      <p className="text-[12.5px] text-smoky-rose">{mini.labels.urgentFirst}</p>
      {/* Red #C62828 appears here only, always with an icon and a label. No entrance motion. */}
      <div role="note" aria-label={mini.labels.urgentAria} className="mt-3 rounded-2xl bg-urgent px-4 py-3.5 text-white">
        <div className="flex items-center gap-2 text-[14px] font-semibold">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path d="M9 1.5l8 14.5H1z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
            <path d="M9 6.5v4.2M9 13v.1" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          </svg>
          {mini.labels.emergency}
        </div>
        <p className="mt-1.5 text-[16px] leading-snug font-medium">{mini.urgent.banner}</p>
        <span className="mt-3 flex h-12 items-center justify-center rounded-[12px] bg-white text-[15px] font-semibold text-urgent">{mini.urgent.action}</span>
      </div>
      <p className="mt-2 font-mono text-[11.5px] text-smoky-rose">{mini.urgent.source}</p>
    </div>
  );
}

function CaseStudy() {
  const bake = story.steps.find((st) => st.label === "Bake-off")!.evidence;
  const groups = bake.kind === "bars" ? bake.groups.slice(1) : [];
  return (
    <div className={frame}>
      <p className="text-[12.5px] text-smoky-rose">{mini.labels.bakeoff}</p>
      <div className="mt-2 flex flex-col gap-3">
        {groups.map((g) => (
          <figure key={g.caption}>
            <figcaption className="text-[11.5px] text-smoky-rose">{g.caption}</figcaption>
            <ul className="mt-1 flex flex-col gap-1">
              {g.rows.map((r) => (
                <li key={r.label} className="grid grid-cols-[52px_1fr_44px] items-center gap-2 text-[13px] text-shadow-grey">
                  <span>{r.label}</span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-tint">
                    <span className={`block h-full rounded-full ${r.label === "Claude" ? "bg-clay" : "bg-smoky-rose/60"}`} style={{ width: `${(r.value / r.of) * 100}%` }} />
                  </span>
                  <span className="text-right font-mono text-[12px]">
                    {r.value}/{r.of}
                  </span>
                </li>
              ))}
            </ul>
          </figure>
        ))}
      </div>
      <p className="mt-2 text-[11.5px] leading-snug text-smoky-rose">{bake.note}</p>
      <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-line pt-3">
        {mini.caseStats.map(([v, l]) => (
          <div key={l}>
            <dt className="sr-only">{l}</dt>
            <dd className="font-display text-[24px] leading-none tracking-[-0.03em] text-shadow-grey">{v}</dd>
            <dd aria-hidden="true" className="mt-1 text-[11.5px] leading-tight text-smoky-rose">
              {l}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export const MINI: Record<CardId, () => React.JSX.Element> = {
  readers: Readers,
  "older-adults": BaCard,
  languages: Languages,
  safety: Sources,
  urgent: Urgent,
  "case-study": CaseStudy,
};
