import { split } from "@/content/app";
import { outputs, summarySections } from "@/content/demo/case1";
import { MealText } from "@/components/app/MealText";
import { EmergencyCard } from "@/components/app/ui";
import { CiteText, fakeButton, Head, hiddenLayer, layer, Words } from "./parts";

// A landing page phone screen (How it works). Compact, but its words and facts come from the app's own
// files (content/app.ts, content/demo/case1.ts), so the two can't drift apart.
// Markup only, nothing here can be focused: How it works owns the motion and finds these by data attributes.
// The phone is 270 x 580 inside, 270 x 480 under 768 px, so a few extras show on the taller one only.

/** 3 · Explain: the summary streams in, each sentence ending in its source. 911 stays above the tabs, never gated. */
export function FamilySummaryScreen() {
  const section = summarySections.vi[0];
  return (
    <div data-ly="2" className={`${layer} overflow-hidden bg-snow`} style={hiddenLayer}>
      <Head eyebrow={split.subtitle} title={split.title} eyebrowClass="max-md:hidden" />
      <div className="mt-2.5">
        <EmergencyCard small title={split.emergencyTitle} text={split.emergencyText} />
      </div>
      <div className="mt-2.5 grid flex-none grid-cols-3 rounded-full border border-line bg-white p-[3px] text-center text-[12.5px] leading-[30px] font-medium text-shadow-grey">
        {split.tabs.map((t, i) => (
          <span key={t} className={i === 0 ? "rounded-full bg-shadow-grey text-white" : undefined}>
            {t}
          </span>
        ))}
      </div>
      {/* Longer than the phone, as in the app: it runs under the button. */}
      <div className="mt-2.5 flex-none rounded-[18px] border border-line bg-white px-3.5 py-3">
        <p className="flex items-center gap-2 text-[12.5px] font-semibold text-smoky-rose">
          {section.title}
          {section.tag ? <span className="rounded-md bg-spectrum px-1.5 py-0.5 text-[11px] leading-[1.3] font-bold text-white">{section.tag}</span> : null}
        </p>
        <div data-stream="en" className="mt-1.5 flex flex-col gap-2 text-[13.5px] leading-[1.45] text-shadow-grey">
          {section.rows.map((i) => {
            const r = outputs.vi.family_summary[i];
            return (
              <p key={i}>
                <MealText text={r.text} render={(s) => <Words text={s} />} icon={(n) => <span data-word="">{n}</span>} />
                <CiteText lines={r.sources} />
              </p>
            );
          })}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 border-t border-line bg-snow px-5 pt-2.5 pb-4">
        <div className={fakeButton.primary}>{split.next}</div>
      </div>
    </div>
  );
}
