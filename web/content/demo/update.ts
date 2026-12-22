// The family update and the saved questions, as plain text for a family chat. SYNTHETIC, case 1.
//
// The update is the model's own summary rows from three sections (What changed, Watch for, Next), word for
// word, each ending in its note lines: nothing is added or reworded. A caregiver previews the exact text,
// then copies it or opens the share sheet. Bridge never sends it.

import { citeText, missingLines, outputs, summarySections, type Lang } from "./case1.ts";
import type { Question } from "./questions.ts";
import type { Pronoun } from "../onboarding.ts";
import { withPronoun } from "./pronoun.ts";

export type UpdateRow = { text: string; sources: number[]; notRead: boolean };
export type UpdateSection = { title: string; rows: UpdateRow[] };

/** The sections a family needs first. Results and the rest stay in the app. */
export const UPDATE_SECTIONS = ["What changed", "Watch for", "Next"];

export function updateSections(lang: Lang, missing: boolean, pronoun: Pronoun = "she"): UpdateSection[] {
  const out = outputs[lang];
  return summarySections[lang]
    .filter((s) => UPDATE_SECTIONS.includes(s.title))
    .map((s) => ({
      title: s.title,
      rows: s.rows.map((i) => {
        const r = out.family_summary[i];
        return { text: withPronoun(r.text, pronoun), sources: r.sources, notRead: missing && r.sources.some((n) => missingLines.includes(n)) };
      }),
    }));
}

type Words = { heading: (name: string) => string; notRead: string; footer: string };

/** The message exactly as it's copied. Plain text: no markdown, since a chat app shows it as typed. */
export function updateText(sections: UpdateSection[], name: string, w: Words): string {
  const body = sections.map((s) => [s.title, ...s.rows.map((r) => `• ${r.notRead ? w.notRead : r.text} [note ${citeText(r.sources)}]`)].join("\n"));
  return [w.heading(name), ...body, w.footer].join("\n\n");
}

export function questionsText(qs: Question[], heading: string): string {
  return [heading, ...qs.map((q, i) => `${i + 1}. ${q.text}`)].join("\n");
}
