import { howItWorks as hiw } from "@/content/hero";
import { hiddenLayer, layer, Words } from "./parts";

// The mock app screens on Mom's phone, shown in How it works (components/landing/hero/HowItWorks.tsx).
// Markup only: How it works owns the motion and finds these by their data attributes.
// Every string comes from content/hero.ts (Case 1 only).

/** 5 · Bà listens: her card, in her language, never Sora */
export function BaCardScreen() {
  return (
    <div data-ly="4" lang="vi" className={`${layer} bg-snow`} style={hiddenLayer}>
      <p className="text-[13px] text-smoky-rose">{hiw.ba.eyebrow}</p>
      <h3 className="mt-0.5 text-[21px] leading-tight font-semibold text-shadow-grey">{hiw.ba.title}</h3>
      <div data-stream="vi" className="mt-4 flex flex-col gap-3 rounded-2xl border border-line bg-white px-4 py-3.5 text-[16px] leading-[1.45] text-shadow-grey">
        {hiw.ba.lines.map((l) => (
          <p key={l.label}>
            <b className="font-semibold">
              <Words text={`${l.label}:`} />
            </b>{" "}
            <Words text={l.text} />
          </p>
        ))}
      </div>
      <p className="mt-2.5 text-[12px] leading-snug text-smoky-rose">{hiw.ba.label}</p>
      <div className="mt-auto flex h-16 items-center justify-center gap-2.5 rounded-[16px] bg-clay text-[18px] font-semibold text-white">
        <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true">
          <path d="M1 1.5l12 6.5-12 6.5z" fill="currentColor" />
        </svg>
        {hiw.ba.listen}
      </div>
    </div>
  
  );
}
