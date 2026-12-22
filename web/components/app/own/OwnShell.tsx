"use client";

// Own-key mode (/app/own): your side, and your loved one's phone beside it on wider screens. On a phone,
// their screen opens once something has been shared.

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ba as baCopy, shell } from "@/content/app";
import { own, ownBa } from "@/content/own";
import { walkthrough } from "@/content/walkthrough";
import type { CheckedCard } from "@/lib/own/pipeline";
import { DesktopLayout, PhoneFrame } from "../Frames";
import { BaWaitingScreen, ChatHead, nextButton, PreviewTag } from "../screens/Ba";
import { AppBar, StepContext, type View } from "../screens/Family";
import { ring, Side, useMedia, useScreenChange } from "../shell";
import { Button, EmergencyCard, Segmented, TranslationLabel } from "../ui";
import { CheckScreen, MissingScreen, NoteScreen, OwnApproveScreen, ResultsScreen, RunScreen, StoppedScreen, WordScreen } from "./screens";
import { cardRows } from "./cardRows";
import { useOwn, type Own } from "./useOwn";
import { ListenCard, useCardVoice } from "./voice";

// Reads what's saved in this browser, so it never renders on the server.
const KeysScreen = dynamic(() => import("./KeysScreen").then((m) => m.KeysScreen), { ssr: false });

function YourScreen({ o, view, onSeeTheirs }: { o: Own; view: View; onSeeTheirs?: () => void }) {
  const p = { o, view };
  switch (o.step) {
    case "keys":
      return <KeysScreen onKeys={o.unlock} />;
    case "note":
      return <NoteScreen {...p} />;
    case "run":
      return <RunScreen {...p} />;
    case "missing":
      return <MissingScreen {...p} />;
    case "words":
      return <WordScreen key={o.asked} {...p} />;
    case "stopped":
      return <StoppedScreen {...p} />;
    case "results":
      return <ResultsScreen {...p} />;
    case "check":
      return <CheckScreen {...p} />;
    case "approve":
      return <OwnApproveScreen {...p} onSeeTheirs={onSeeTheirs} />;
  }
}

/** One approved card at a time, at their pace. No greeting by name: how to address them isn't in the note. */
function TheirScreen({ o }: { o: Own }) {
  if (o.share !== "shared") return <BaWaitingScreen text={o.share === "undo" ? walkthrough.sending : own.theirs.waiting} sending={o.share === "undo"} />;
  return <TheirCard key={o.at} o={o} c={o.ready[o.at]} />;
}

function TheirCard({ o, c }: { o: Own; c: CheckedCard }) {
  const lang = o.note.lang;
  const t = baCopy[lang];
  const last = o.at >= o.ready.length - 1;
  const change = c.card.type === "medicine" && c.card.change !== "none" ? ownBa[lang].change[c.card.change] : null;
  const rows = cardRows(c, lang);
  const v = useCardVoice(o, c);
  return (
    <div lang={lang} className="flex min-h-full flex-col gap-4 px-5 pb-6">
      <PreviewTag text={own.theirs.tag} />
      {/* The mouth only follows a real clip; a device voice can't be read that way, so it stays still. */}
      <ChatHead speaking={v.state === "playing" && !!o.keys?.google} audio={v.el} />
      {c.is911 ? (
        <EmergencyCard big lang={lang} title={c.text.title} text={rows.map((r) => r.text).join(" ")} />
      ) : (
        <section className="rounded-[22px] border border-line bg-white px-5 py-4 text-[19px] leading-[1.45] text-shadow-grey">
          {change ? <p className="mb-1.5 w-fit rounded-md bg-spectrum px-2 py-0.5 text-[15px] font-medium text-white">{change}</p> : null}
          <h3 className="text-[21px] font-semibold">{c.text.title}</h3>
          {rows.map((r, i) => (
            <p key={i} className="mt-1.5">
              {r.label ? <b className="font-semibold">{r.label}: </b> : null}
              {r.text}
            </p>
          ))}
        </section>
      )}
      <TranslationLabel text={t.translated} lang={lang} />
      <div className="mt-auto flex flex-col gap-3 pt-2">
        <ListenCard v={v} lang={lang} />
        {!last ? (
          <button type="button" className={nextButton} onClick={() => o.setAt(o.at + 1)}>
            {t.next}
          </button>
        ) : o.ready.length > 1 ? (
          <button type="button" className={nextButton} onClick={() => o.setAt(0)}>
            {t.again}
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** Where each screen sits in your five steps, as in the demo. */
const STEP_OF: Record<Own["step"], number> = { keys: 0, note: 1, run: 1, missing: 1, words: 1, stopped: 1, results: 2, check: 3, approve: 4 };

/**
 * Next keeps a page you left in memory, hidden, so its keys and note would still be there. Its effects are
 * cleaned up when it's hidden, so that's when this starts the page over: leaving locks the keys.
 */
export function OwnShell() {
  const [visit, setVisit] = useState(0);
  useEffect(() => () => setVisit((n) => n + 1), []);
  return <OwnPage key={visit} />;
}

function OwnPage() {
  const o = useOwn();
  const both = useMedia("(min-width: 768px)");
  const wide = useMedia("(min-width: 1180px)");
  const view: View = wide ? "desktop" : "phone";
  const [side, setSide] = useState<"you" | "loved-one">("you");
  const shared = o.share === "shared";
  // On a phone their side only exists once something was shared.
  const now = shared ? side : "you";
  const stage = useRef<HTMLElement>(null);
  const playing = useRef(false);
  useScreenChange(stage, "you", `${o.step}:${o.asked}:${o.share}`, playing);
  useScreenChange(stage, "loved-one", `${shared}:${o.at}`, playing);

  const screen = <YourScreen o={o} view={view} onSeeTheirs={both ? undefined : () => setSide("loved-one")} />;
  const yours = (
    <StepContext.Provider value={shared ? 5 : STEP_OF[o.step]}>
      {/* Desktop results fill the window and scroll inside their own boxes; every other screen scrolls whole. */}
      {view === "desktop" && o.step === "results" ? (
        <div className="flex h-full min-h-0 flex-col">
          <AppBar view={view} label={own.label} />
          {screen}
        </div>
      ) : (
        <div className="flex min-h-full flex-col">
          <AppBar view={view} label={own.label} />
          <div className={view === "phone" ? "flex flex-1 flex-col gap-4 px-5 pt-4 pb-6" : `mx-auto flex w-full flex-1 flex-col gap-4 px-8 pt-8 pb-10 ${o.step === "check" ? "max-w-[980px]" : "max-w-[600px]"}`}>{screen}</div>
        </div>
      )}
    </StepContext.Provider>
  );

  return (
    <div className="flex min-h-svh flex-col bg-tint [--chrome:65px] md:[--chrome:170px]">
      <header className="border-b border-line bg-snow">
        <div className="flex h-16 items-center justify-between gap-2 px-3 md:h-[72px] md:px-8">
          <Link href="/app" className={`inline-flex min-h-12 min-w-12 items-center gap-2 rounded-lg text-[15px] font-medium text-clay underline-offset-4 hover:underline max-md:justify-center md:pr-2 ${ring}`}>
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M8.5 2.5L4 7l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className={shared ? "max-md:sr-only" : ""}>{own.back}</span>
          </Link>
          <h1 className="sr-only">{own.heading}</h1>
          {shared && !both ? <Segmented hideLabel label={shell.side.label} options={shell.side.options} value={side} onChange={setSide} /> : null}
          {o.keys ? (
            <Button
              variant="quiet"
              onClick={() => {
                setSide("you");
                o.lock();
              }}
            >
              {own.lock}
            </Button>
          ) : null}
        </div>
      </header>
      {/* Hidden on a wide screen until `wide` is known: see AppShell. */}
      <main ref={stage} className={`mx-auto flex w-full flex-1 justify-center md:gap-6 md:px-6 md:py-5 lg:gap-12 ${wide ? "" : "min-[1180px]:invisible"} ${view === "desktop" ? "max-w-[1600px] xl:gap-8" : ""}`}>
        {both || now === "you" ? (
          <Side side="you" title={walkthrough.you} className={view === "desktop" ? "flex-1" : "w-full md:max-w-[390px]"}>
            {view === "desktop" ? (
              <DesktopLayout label={own.region.you}>{yours}</DesktopLayout>
            ) : (
              <PhoneFrame fit label={own.region.you}>
                {yours}
              </PhoneFrame>
            )}
          </Side>
        ) : null}
        {both || now === "loved-one" ? (
          <Side side="loved-one" title={walkthrough.lovedOne} className="w-full md:max-w-[390px]">
            <PhoneFrame fit label={own.region["loved-one"]}>
              <TheirScreen o={o} />
            </PhoneFrame>
          </Side>
        ) : null}
      </main>
    </div>
  );
}
