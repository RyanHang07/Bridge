import { phone } from "@/content/hero";
import { Check, hiddenLayer, layer } from "./parts";

// The mock app screens on Mom's phone, shown in How it works (components/landing/hero/HowItWorks.tsx).
// Markup only: How it works owns the motion and finds these by their data attributes.
// Every string comes from content/hero.ts (Case 1 only).

/** 2 · Confirm: the word Bridge couldn't read */
export function WordCheckScreen() {
  const w = phone.wordCheck;
  return (
    <div data-ly="1" className={`${layer} bg-[#FFF8F4]`} style={hiddenLayer}>
      <p className="text-[12.5px] text-smoky-rose">{w.eyebrow}</p>
      <h3 className="mt-0.5 text-[19px] leading-tight font-semibold text-shadow-grey">{w.title}</h3>
      <div className="mt-3 rounded-xl border border-line bg-paper px-2.5 py-3 text-[12.5px] leading-snug whitespace-nowrap text-ink">
        {w.lineBefore} <span className="inline-block rounded bg-clay-1/50 px-1 blur-[1.6px]">{w.unclearWord}</span>
        {w.lineAfter}
      </div>
      <p className="mt-1.5 font-mono text-[11.5px] text-smoky-rose">{w.source}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {w.choices.map((c) => (
          <span
            key={c}
            className="relative inline-flex min-h-10 items-center gap-1.5 overflow-hidden rounded-full border border-line bg-white px-3.5 text-[15px] text-shadow-grey"
          >
            {c === w.picked && (
              <span className="opacity-0">
                <Check />
              </span>
            )}
            {c}
            {c === w.picked && (
              <span data-chip-fill="" className="absolute inset-0 flex items-center justify-center gap-1.5 rounded-full bg-clay text-white" style={{ visibility: "hidden" }}>
                <Check />
                {c}
              </span>
            )}
          </span>
        ))}
      </div>
      <p className="mt-3 text-[13.5px] leading-snug text-body">{w.microcopy}</p>
      <div className="mt-auto flex h-14 items-center justify-center rounded-[15px] bg-clay text-[15px] font-medium text-white">
        {w.confirmed}
      </div>
    </div>
  );
}
