import { approve, medCard } from "@/content/app";
import { Check, fakeButton, Head, hiddenLayer, layer } from "./parts";

// A landing page phone screen (How it works). Compact, but its words and facts come from the app's own
// files (content/app.ts, content/demo/case1.ts), so the two can't drift apart (Ryan, Dec 18).
// Markup only, nothing here can be focused: How it works owns the motion and finds these by data attributes.
// The phone is 270 x 580 inside, 270 x 480 under 768 px, so a few extras show on the taller one only.

const ready = [approve.items.metformin, approve.items.lowSugar, approve.items.emergency, approve.items.flu];

function Lists() {
  return (
    <>
      <div className="mt-3 flex-none rounded-2xl border border-line bg-white px-3.5 py-2.5">
        <p className="text-[12.5px] font-semibold text-smoky-rose">{approve.ready}</p>
        {ready.map((r) => (
          <p key={r} className="mt-1.5 flex items-center gap-2 text-[14px] leading-snug text-shadow-grey">
            <Check className="flex-none text-clay" />
            {r}
          </p>
        ))}
      </div>
      <div className="mt-2.5 flex-none rounded-2xl border border-dashed border-spectrum/60 bg-[#F4F4FF] px-3.5 py-2.5">
        <p className="text-[12.5px] font-semibold text-spectrum">{approve.held}</p>
        <p className="mt-0.5 text-[13.5px] leading-snug text-shadow-grey">
          {approve.items.amlodipine} · {medCard.pending}
        </p>
        <p className="mt-0.5 text-[12.5px] leading-snug text-body">{approve.heldWhy}</p>
      </div>
    </>
  );
}

/** 5 · Approve: what goes and what's held back, then the 10 second undo counting down. */
export function ApproveScreen() {
  const [before, after] = approve.undoBody(approve.seconds).split(String(approve.seconds));
  return (
    <div data-ly="4" className={`${layer} bg-snow`} style={hiddenLayer}>
      <Head eyebrow={approve.eyebrow} title={approve.title} />
      <p className="mt-1.5 text-[13px] leading-snug text-body max-md:hidden">{approve.body}</p>
      <Lists />
      <div className={`${fakeButton.primary} mt-auto`}>{approve.button(ready.length)}</div>
      <div data-undo="" className={`${layer} bg-snow`} style={hiddenLayer}>
        <Head eyebrow={approve.eyebrow} title={approve.undoTitle} />
        {/* The undo sits right under the title, as in the app. */}
        <p className="mt-1.5 text-[13px] leading-snug text-body">
          {before}
          <span data-undo-count="" className="tabular-nums">
            {approve.seconds}
          </span>
          {after}
        </p>
        <div className="mt-2 h-1 flex-none overflow-hidden rounded-full bg-line">
          <div data-undo-bar="" className="h-full origin-left rounded-full bg-clay" />
        </div>
        <div className={`${fakeButton.secondary} mt-3 max-md:mt-2.5 max-md:h-10`}>{approve.undo}</div>
        <Lists />
      </div>
    </div>
  );
}
