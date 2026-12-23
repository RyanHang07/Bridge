import { verify } from "@/content/app";
import { backTranslation } from "@/content/demo/case1";
import { MealText } from "@/components/app/MealText";
import { Confidence } from "@/components/app/ui";
import { fakeButton, Head, hiddenLayer, layer } from "./parts";

// A landing page phone screen (How it works). Compact, but its words and facts come from the app's own
// files (content/app.ts, content/demo/case1.ts), so the two can't drift apart.
// Markup only, nothing here can be focused: How it works owns the motion and finds these by data attributes.
// The phone is 270 x 580 inside, 270 x 480 under 768 px, so a few extras show on the taller one only.

type Row = { label: string; original: string; back: string };

function Lines({ r }: { r: Row }) {
  return (
    <div className="px-3.5 pt-2.5 pb-2 text-[14px] leading-[1.35] text-shadow-grey">
      <p className="text-[11px] font-medium text-smoky-rose">{verify.original.vi}</p>
      <p lang="vi">
        <b className="font-semibold">{r.label}:</b> <MealText text={r.original} />
      </p>
      <p className="mt-1.5 text-[11px] font-medium text-smoky-rose">{verify.english}</p>
      <p>
        <MealText text={r.back} />
      </p>
    </div>
  );
}

/**
 * 4 · Check: the card in Vietnamese, and what the other AI read it back as. One term is tricky; picking the
 * plainer words swaps them in. The flag on it was set by hand, and the screen says so where there's room.
 */
export function VerifyScreen() {
  const [take, why] = backTranslation.vi;
  return (
    <div data-ly="3" className={`${layer} bg-snow`} style={hiddenLayer}>
      <Head eyebrow={`${verify.eyebrow} · Metformin`} title={verify.title} />
      <p className="mt-1 font-mono text-[11px] text-smoky-rose max-md:hidden">{verify.backBy.vi}</p>
      <div className="mt-2.5 flex-none rounded-2xl border border-line bg-white">
        <Lines r={take} />
        <div className="border-t border-line px-3.5 py-1.5">
          <Confidence level={take.confidence} label={verify.high} />
        </div>
      </div>
      <div className="relative mt-2.5 flex-none">
        <div className="rounded-2xl border border-[#F0D3B0] bg-white">
          <Lines r={why} />
          <div className="border-t border-line px-3.5 pt-1.5 pb-2.5">
            <Confidence level="low" label={verify.low} />
            <p className="mt-1.5 text-[12px] leading-[1.4] text-body max-md:hidden">{why.note}</p>
            <div className={`${fakeButton.primary} mt-2 h-10`}>{verify.useFallback}</div>
          </div>
        </div>
        <div data-plainer="" className="absolute -inset-0.5 flex flex-col bg-snow p-0.5" style={{ visibility: "hidden" }}>
          <div className="rounded-2xl border border-line bg-white">
            <Lines r={{ label: why.label, original: why.fallback!, back: why.fallbackBack! }} />
            <div className="border-t border-line px-3.5 py-1.5">
              <Confidence level="high" label={verify.high} />
            </div>
          </div>
          <div className={`${fakeButton.primary} mt-auto mb-0.5 max-md:hidden`}>{verify.next}</div>
        </div>
      </div>
    </div>
  );
}
