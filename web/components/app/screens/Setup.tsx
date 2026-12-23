"use client";

// Onboarding. Their phone first: whoever is helping types the loved one's name and picks what
// to call them, then the phone shows a pairing code. Your side enters the code to connect.
// Their screens: Hanken only, 64px targets, their language first with English under it for the helper.
// Demo: nothing is sent; the names live in the demo's state.

import { useId, useState } from "react";
import { pickLanguage, pair, pronounHint, nameHint, demoCode, greeting, showCode, theirSetup, type Person, type Pronoun } from "@/content/onboarding";
import type { Lang } from "@/content/demo/case1";
import { TalkingMark } from "../TalkingMark";
import { ActionBar, Button } from "../ui";
import { AppBar, Eyebrow, H, type View } from "./Family";

const ring = "focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_var(--color-snow),0_0_0_6px_var(--color-spectrum)]";
const field = `w-full rounded-[14px] border border-line bg-white px-4 text-shadow-grey placeholder:text-smoky-rose/70 ${ring}`;

type Edit = { person: Person; onChange: (p: Partial<Person>) => void };

/** Their phone, first use: pick a language. Big targets, each name in its own language. */
export function TheirLanguageScreen({ lang, onPick }: { lang: Lang; onPick: (l: Lang) => void }) {
  return (
    <div className="flex min-h-full flex-col justify-center gap-5 px-5 pt-4 pb-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-tint">
          <TalkingMark mood="rest" size={40} />
        </span>
        <h2 className="text-[22px] font-semibold text-shadow-grey">{pickLanguage.title}</h2>
        <p lang="en" className="text-[15px] text-smoky-rose">
          {pickLanguage.en}
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {pickLanguage.options.map((o) => (
          <li key={o.value}>
            <button
              type="button"
              lang={o.value}
              data-tap={o.value === lang ? "their-lang" : undefined}
              data-pick-lang={o.value}
              onClick={() => onPick(o.value)}
              className={`flex min-h-16 w-full items-center gap-4 rounded-[18px] border-2 bg-white px-4 py-3 text-left ${o.value === lang ? "border-clay" : "border-line"} ${ring}`}
            >
              <span className="flex flex-col">
                <span className="text-[21px] font-semibold text-shadow-grey">{o.label}</span>
                <span lang="en" className="text-[14px] text-smoky-rose">
                  {o.en}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Their phone, step 1: the helper fills in their name and what to call them. */
export function TheirSetupScreen({ lang, person, onChange, onDone }: Edit & { lang: Lang; onDone: () => void }) {
  const t = theirSetup[lang];
  const id = useId();
  return (
    <div lang={lang} className="flex min-h-full flex-col gap-5 px-5 pt-4 pb-6">
      <p lang="en" className="mx-auto w-fit rounded-full border border-dashed border-smoky-rose/50 px-3 py-1 text-[12px] font-medium text-smoky-rose">
        {t.helper}
      </p>
      <div className="flex items-center gap-3">
        <span className="flex size-14 items-center justify-center rounded-full bg-tint">
          <TalkingMark mood="rest" size={36} />
        </span>
        <h2 className="text-[22px] font-semibold text-shadow-grey">{t.title}</h2>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-name`} className="text-[19px] font-semibold text-shadow-grey">
          {t.name} <span lang="en" className="text-[14px] font-normal text-smoky-rose">· {nameHint}</span>
        </label>
        <input
          id={`${id}-name`}
          data-their-name=""
          value={person.name}
          onChange={(e) => onChange({ name: e.target.value })}
          autoComplete="off"
          className={`${field} h-16 text-[20px]`}
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[19px] font-semibold text-shadow-grey">{t.call}</legend>
        {(["she", "he", "they"] as Pronoun[]).map((p) => (
          <label
            key={p}
            className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-[18px] border-2 px-4 has-[:focus-visible]:shadow-[0_0_0_3px_var(--color-spectrum)] ${person.pronoun === p ? "border-clay bg-clay/5" : "border-line bg-white"}`}
          >
            <input type="radio" name={`${id}-call`} value={p} checked={person.pronoun === p} onChange={() => onChange({ pronoun: p })} className="size-5 accent-clay" />
            <span className="flex flex-col">
              <span className="text-[19px] font-semibold text-shadow-grey">{t.options[p]}</span>
              <span lang="en" className="text-[14px] text-smoky-rose">
                {pronounHint[p]}
              </span>
            </span>
          </label>
        ))}
      </fieldset>

      <p className="rounded-[18px] bg-tint px-4 py-3 text-[17px] text-shadow-grey">
        {t.hears} <b className="font-semibold">{greeting(lang, person)}</b>
      </p>

      <Button data-tap="their-save" variant="ba" className="mt-auto w-full" onClick={onDone} disabled={!person.name.trim()}>
        {t.done}
      </Button>
    </div>
  );
}

/** Their phone, step 2: the pairing code, big, until the caregiver enters it. */
export function TheirCodeScreen({ lang }: { lang: Lang }) {
  const t = theirSetup[lang];
  return (
    <div lang={lang} className="flex min-h-full flex-col items-center justify-center gap-5 px-7 pb-16 text-center">
      <span className="flex size-20 items-center justify-center rounded-full bg-tint">
        <TalkingMark mood="rest" size={48} />
      </span>
      <h2 className="text-[19px] font-semibold text-shadow-grey">{t.code}</h2>
      <p data-pair-code="" aria-label={demoCode.split("").join(" ")} className="text-[44px] font-semibold tracking-[0.08em] text-shadow-grey tabular-nums">
        {showCode(demoCode)}
      </p>
      <p className="text-[19px] leading-snug text-shadow-grey">{t.codeHint}</p>
      <p lang="en" className="text-[14px] leading-snug text-smoky-rose">
        {t.codeHintEn}
      </p>
    </div>
  );
}

/** Your side: enter the code from their phone, and say who you are. */
export function PairScreen({
  view,
  person,
  onChange,
  theirDone,
  onPair,
  onSkip,
  onSeeTheirs,
}: Edit & { view: View; theirDone: boolean; onPair: () => void; onSkip: () => void; onSeeTheirs?: () => void }) {
  const phone = view === "phone";
  const id = useId();
  const [code, setCode] = useState("");
  const [tried, setTried] = useState(false);
  const ok = code.replace(/\D/g, "") === demoCode;
  const connect = () => {
    setTried(true);
    if (ok) onPair();
  };
  return (
    <div className="flex min-h-full flex-col">
      <AppBar view={view} />
      <div className={phone ? "flex flex-1 flex-col gap-5 px-5 pt-6 pb-6" : "mx-auto flex w-full max-w-[560px] flex-1 flex-col gap-5 px-8 pt-8 pb-6"}>
        <div>
          <Eyebrow>{pair.eyebrow}</Eyebrow>
          <div className="mt-1">
            <H big>{pair.title}</H>
          </div>
          <p className="mt-3 text-[16px] leading-relaxed text-body">{pair.body}</p>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-code`} className="text-[15px] font-semibold text-shadow-grey">
            {pair.code}
          </label>
          <input
            id={`${id}-code`}
            data-pair-input=""
            inputMode="numeric"
            autoComplete="off"
            maxLength={7}
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setTried(false);
            }}
            onKeyDown={(e) => e.key === "Enter" && connect()}
            aria-invalid={tried && !ok}
            aria-describedby={`${id}-code-msg`}
            className={`${field} h-14 text-[22px] tracking-[0.12em] tabular-nums`}
          />
          <p id={`${id}-code-msg`} aria-live="polite" className="text-[13.5px] text-body">
            {tried && !ok ? <span className="font-medium text-shadow-grey">{pair.wrong}</span> : theirDone ? null : pair.notYet}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button data-tap="pair-fill" variant="secondary" disabled={!theirDone} onClick={() => setCode(showCode(demoCode))}>
              {pair.fill}
            </Button>
            {!theirDone && onSeeTheirs ? (
              <Button variant="quiet" onClick={onSeeTheirs}>
                {pair.seeTheirs}
              </Button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-2">
            <label htmlFor={`${id}-you`} className="text-[15px] font-semibold text-shadow-grey">
              {pair.you}
            </label>
            <input id={`${id}-you`} value={person.yourName} onChange={(e) => onChange({ yourName: e.target.value })} autoComplete="off" className={`${field} h-12 text-[16px]`} />
          </div>
        </div>

        <p className="text-[13px] text-smoky-rose">{pair.privacy}</p>

      </div>
      <ActionBar
        view={view}
        aside={
          <>
            <Button variant="quiet" onClick={onSkip} aria-describedby={`${id}-skip`}>
              {pair.skip}
            </Button>
            <p id={`${id}-skip`} className={`text-[13px] text-smoky-rose ${phone ? "text-center" : "order-first"}`}>
              {pair.skipHint}
            </p>
          </>
        }
      >
        <Button data-tap="pair-connect" onClick={connect} disabled={!code.trim()}>
          {pair.connect}
        </Button>
      </ActionBar>
    </div>
  );
}
