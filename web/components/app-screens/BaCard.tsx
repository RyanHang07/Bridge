import { ba } from "@/content/app";
import { backTranslation, outputs, pillLooks, type MedicineCard } from "@/content/demo/case1";
import { MealText } from "@/components/app/MealText";
import { MedCard } from "@/components/app/MedCard";
import { PlayIcon, TranslationLabel } from "@/components/app/ui";
import { MarkSvg } from "@/components/ui/Mark";
import { hiddenLayer, layer, Words } from "./parts";

// A landing page phone screen (How it works). Compact, but its words and facts come from the app's own
// files (content/app.ts, content/demo/case1.ts), so the two can't drift apart.
// Markup only, nothing here can be focused: How it works owns the motion and finds these by data attributes.
// The phone is 270 x 580 inside, 270 x 480 under 768 px, so a few extras show on the taller one only.

const t = ba.vi;
const card = outputs.vi.cards.find((c): c is MedicineCard => c.type === "medicine" && c.change === "dose_changed")!;
/** The plainer words picked in the check step. */
const why = backTranslation.vi.find((r) => r.fallback)!.fallback!;

/** 6 · Listen: their card, in their language, the medicine named three ways. Never Sora. */
export function BaCardScreen() {
  const look = pillLooks.Metformin;
  return (
    <div data-ly="5" lang="vi" className={`${layer} bg-snow`} style={hiddenLayer}>
      <div className="flex items-center gap-2.5">
        <span className="flex size-10 items-center justify-center rounded-full bg-tint">
          <MarkSvg className="h-auto w-[26px]" />
        </span>
        <span className="text-[16px] font-semibold text-shadow-grey">Bridge</span>
      </div>
      <div data-stream="vi" className="mt-2.5 flex-none">
        <MedCard
          size="mini"
          named={{ for: <Words text={why} />, looks: <Words text={look.vi} />, name: <Words text="Metformin 500 mg" /> }}
          pill={{ shape: look.shape, color: look.color }}
          takeLabel={t.take}
          take={<MealText text={card.take} render={(s) => <Words text={s} />} icon={(n) => <span data-word="">{n}</span>} />}
          changeLabel={t.changed}
          changed
          newBottle={t.newBottle}
          illustration={t.illustration}
        />
      </div>
      <div className="mt-2.5">
        <TranslationLabel text={t.translated} lang="vi" small />
      </div>
      <div className="mt-auto flex h-14 flex-none items-center justify-center gap-2.5 rounded-[18px] bg-clay text-[18px] font-semibold text-white shadow-[0_2px_0_rgba(41,37,38,0.22)]">
        <PlayIcon playing={false} />
        {t.listen}
      </div>
      <div className="mt-2.5 flex h-12 flex-none items-center justify-center rounded-[18px] border-2 border-line bg-white text-[17px] font-semibold text-shadow-grey max-md:hidden">{t.next}</div>
    </div>
  );
}
