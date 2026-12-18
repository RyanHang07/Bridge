import { own, ownBa } from "@/content/own";
import type { CardText, CheckedCard, Lang } from "@/lib/own/pipeline";

/** The lines of a card, with their labels. A stopped medicine never says "use". */
export function cardRows(c: CheckedCard, lang: Lang, english?: CardText): { label?: string; text: string }[] {
  const text = english ?? c.text;
  const stopped = c.card.type === "medicine" && c.card.change === "stopped";
  const L = english ? own.check.labels : { use: ownBa[lang].use, for: lang === "vi" ? "Để" : "Para", doctor: ownBa[lang].callDoctor };
  return [
    ...(text.take ? [{ label: stopped ? undefined : L.use, text: text.take }] : []),
    ...(text.for ? [{ label: L.for, text: text.for }] : []),
    ...(text.call_doctor_if ? [{ label: L.doctor, text: text.call_doctor_if }] : []),
    ...(text.text ? [{ text: text.text }] : []),
  ];
}
