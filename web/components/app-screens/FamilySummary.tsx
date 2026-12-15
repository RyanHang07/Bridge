import { howItWorks as hiw, summary } from "@/content/hero";
import { hiddenLayer, layer, Words } from "./parts";

// The mock app screens on Mom's phone, shown in How it works (components/landing/hero/HowItWorks.tsx).
// Markup only: How it works owns the motion and finds these by their data attributes.
// Every string comes from content/hero.ts (Case 1 only).

/** 3 · Explain: the family summary streams in, with its source line */
export function FamilySummaryScreen() {
  const row = summary.rows[0];
  return (
    <div data-ly="2" className={`${layer} bg-[#FBF8FF]`} style={hiddenLayer}>
      <p className="text-[12.5px] text-smoky-rose">{hiw.explain.eyebrow}</p>
      <h3 className="mt-0.5 text-[19px] leading-tight font-semibold text-shadow-grey">{summary.title}</h3>
      <div className="mt-4 rounded-2xl border border-line bg-white px-4 py-3.5">
        <span className="mb-2 inline-block rounded-md bg-spectrum px-2 py-0.5 text-[12px] font-medium text-white">{row.tag}</span>
        <p data-stream="en" className="text-[16px] leading-[1.5] text-shadow-grey">
          <Words text={row.text} />
        </p>
        <p className="mt-2 font-mono text-[12px] text-smoky-rose">{row.source}</p>
      </div>
      <div className="mt-auto flex h-14 items-center justify-center rounded-[15px] bg-clay text-[15px] font-medium text-white">
        {hiw.explain.button}
      </div>
    </div>
  );
}
