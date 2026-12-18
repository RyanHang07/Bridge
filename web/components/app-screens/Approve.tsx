import { howItWorks as hiw } from "@/content/hero";
import { hiddenLayer, layer } from "./parts";

// The mock app screens on Mom's phone, shown in How it works (components/landing/hero/HowItWorks.tsx).
// Markup only: How it works owns the motion and finds these by their data attributes.
// Every string comes from content/hero.ts (Case 1 only).

/** 4 · Approve: a caregiver shares with a 10 second undo that drains */
export function ApproveScreen() {
  return (
    <div data-ly="3" className={`${layer} bg-snow`} style={hiddenLayer}>
      <p className="text-[12.5px] text-smoky-rose">{hiw.approve.eyebrow}</p>
      <h3 className="mt-0.5 text-[19px] leading-tight font-semibold text-shadow-grey">{hiw.approve.title}</h3>
      <div className="mt-4 rounded-2xl border border-line bg-white px-4 py-3.5 text-shadow-grey">
        <p className="text-[17px] font-semibold">{hiw.approve.medicine}</p>
        <p lang="vi" className="mt-1 text-[14px] text-smoky-rose">
          {hiw.approve.take}
        </p>
        <p className="mt-2.5 font-mono text-[12px] text-smoky-rose">{hiw.approve.source}</p>
      </div>
      <div className="relative mt-auto flex h-14 items-center justify-center overflow-hidden rounded-[15px] bg-clay text-[15px] font-medium text-white">
        <span aria-hidden="true" className="absolute inset-0 flex gap-[3px] p-[3px] opacity-30">
          {[0, 1, 2, 3].map((k) => (
            <span key={k} className="relative flex-1 overflow-hidden rounded-[12px]">
              <span data-undo-seg="" className="absolute inset-0 origin-left bg-white" />
            </span>
          ))}
        </span>
        <span className="relative">{hiw.approve.button}</span>
      </div>
    </div>
  );
}
