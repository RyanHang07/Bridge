import { wordCheck as w } from "@/content/app";
import { SourceLine } from "@/components/app/ui";
import { Check, fakeButton, Head, hiddenLayer, layer } from "./parts";

// A landing page phone screen (How it works). Compact, but its words and facts come from the app's own
// files (content/app.ts, content/demo/case1.ts), so the two can't drift apart (Ryan, Dec 18).
// Markup only, nothing here can be focused: How it works owns the motion and finds these by data attributes.
// The phone is 270 x 580 inside, 270 x 480 under 768 px, so a few extras show on the taller one only.

/** 2 · Confirm: the word Bridge couldn't read. The tap fills the chip and wakes the button. */
export function WordCheckScreen() {
  return (
    <div data-ly="1" className={`${layer} bg-snow`} style={hiddenLayer}>
      <Head eyebrow={w.eyebrow} title={w.title} />
      <div className="mt-4 rounded-xl border border-line bg-paper px-3 py-3 font-mono text-[13px] leading-[1.6] text-ink">
        {w.lineBefore} <span className="inline-block rounded bg-clay-1/60 px-1 leading-snug blur-[1.6px]">{w.unclearWord}</span>
        {w.lineAfter}
      </div>
      <SourceLine lines={[w.line]} className="mt-1.5" />
      <div className="mt-4 flex flex-wrap gap-2">
        {w.choices.map((c) => (
          <span key={c} className="relative inline-flex min-h-11 items-center overflow-hidden rounded-full border border-line bg-white px-4 text-[15px] text-shadow-grey">
            {c}
            {c === w.picked && (
              <span data-chip-fill="" className="absolute -inset-px flex items-center justify-center gap-1 rounded-full bg-clay text-white" style={{ visibility: "hidden" }}>
                {c}
              </span>
            )}
          </span>
        ))}
      </div>
      <p className="mt-3 text-[14px] leading-snug text-body">{w.microcopy}</p>
      <div className="relative mt-auto">
        <div className={`${fakeButton.primary} opacity-55 shadow-none`}>{w.pickFirst}</div>
        <div data-chip-fill="" className={`${fakeButton.primary} absolute inset-0 gap-1.5`} style={{ visibility: "hidden" }}>
          <Check />
          {w.confirm}: {w.picked}
        </div>
      </div>
    </div>
  );
}
