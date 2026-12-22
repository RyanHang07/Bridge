// Questions for the clinic. SYNTHETIC, case 1.
//
// They start from the model's flags (each one cites its note line) and grow from the chat's "Add to
// questions". Every question is the caregiver's to edit, remove or restore. Written in English, for
// the caregiver to ask; they use the pronoun from onboarding. Each question's facts come from its
// flag; nothing new is added.
//
// Vietnamese: the model (Gemini) didn't flag the phone interpreter (line 4); Claude did for Spanish.
// The demo adds it by hand for Vietnamese and says so (`byHand`).
// `handoff`: added when a caregiver keeps a weak translation line, which holds that line.

import { outputs, type Lang } from "./case1.ts";
import { cap, en, type Pronoun } from "../onboarding.ts";

export type Question = { id: string; text: string; lines: number[]; from: "flag" | "chat" | "check"; byHand?: boolean };

/** One question per flag that is something to ask the clinic (not the time to set from the bottle). */
function fromFlag(line: number, pronoun: Pronoun): Omit<Question, "from"> | null {
  const p = en(pronoun);
  switch (line) {
    case 13:
      return { id: "lisinopril", text: "Should lisinopril 10 mg continue? It's on the medicine list, but the plan doesn't mention it.", lines: [13] };
    case 5:
      return { id: "fatigue", text: `${cap(p.subj)} ${p.has} felt very tired for 2 weeks, and the plan doesn't mention it. What should we do about it?`, lines: [5] };
    case 14:
      return { id: "sugar", text: `For low blood sugar, how much sugar should ${p.subj} eat, and what should we recheck?`, lines: [14] };
    case 4:
      return { id: "interpreter", text: "Can we have a professional interpreter at the next visit, instead of the phone?", lines: [4] };
    default:
      return null;
  }
}

export function seedQuestions(lang: Lang, pronoun: Pronoun, held: boolean): Question[] {
  const flags = outputs[lang].flags.map((f) => f.line);
  const list: Question[] = flags.map((l) => fromFlag(l, pronoun)).filter((q): q is Omit<Question, "from"> => !!q).map((q) => ({ ...q, from: "flag" as const }));
  if (!flags.includes(4)) list.push({ ...fromFlag(4, pronoun)!, from: "flag", byHand: true });
  if (held)
    list.push({
      id: "handoff",
      text: `The words for what metformin is for didn't translate clearly. Can an interpreter go over the metformin card with ${p(pronoun)}?`,
      lines: [11],
      from: "check",
    });
  return list;
}
const p = (pronoun: Pronoun) => en(pronoun).obj;

/** Chat adds that aren't already a flag question. */
export function chatQuestion(id: string, text: string): Question {
  return { id, text, lines: [], from: "chat" };
}
