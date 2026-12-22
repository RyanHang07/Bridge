// "Ask about this note", demo mode: recorded answers for case 1. SYNTHETIC.
//
// Every fact here is already in case1.ts (the v2.6 outputs that passed the case 1 answer key)
// or the answer key's jargon map. No new model text, nothing the note
// doesn't say. Every sentence carries its note lines. A unit test checks that every number appears in
// the note and every line exists (lib/chat.test.mts). The caregiver reads English in both languages.
//
// Kinds: "answer" (from the note), "unknown" (the note doesn't say), "refusal" (diagnosis, prognosis
// or advice), "urgent" (the 911 card first). `add` is what "Add to questions" puts on the list.
// `missing`: the answer when lines 17 to 19 aren't in the photo (the "part of the page" demo).

import type { SummaryRow } from "./case1";
import { cap, en, type Pronoun } from "../onboarding.ts";

export type ChatKind = "answer" | "unknown" | "refusal" | "urgent";
export type ChatAnswer = { kind: ChatKind; rows: SummaryRow[]; add?: string };
export type ChatItem = { id: string; q: string; answer: ChatAnswer; missing?: ChatAnswer };

/** The questions use the pronoun set up on their phone (he, she or they). The answers use none. */
export function chatFor(pronoun: Pronoun): ChatItem[] {
  const p = en(pronoun);
  return [
  {
    id: "changed",
    q: "What changed at this visit?",
    answer: {
      kind: "answer",
      rows: [
        { text: "One medicine changed: metformin went from 500 mg once a day to 500 mg twice a day, with breakfast and dinner.", sources: [11, 12, 37] },
        { text: "Why, from the note: the blood sugar test (A1c) went from 7.6 to 8.4, so blood sugar is not at goal yet.", sources: [7, 11] },
        { text: "No change: amlodipine 5 mg once a day.", sources: [10] },
      ],
    },
  },
  {
    id: "lisinopril",
    q: `${cap(p.is)} ${p.subj} still taking lisinopril?`,
    answer: {
      kind: "unknown",
      rows: [
        { text: "The note doesn't say. Lisinopril 10 mg is on both medicine lists, but the doctor's plan doesn't mention keeping, changing or stopping it.", sources: [13, 35] },
      ],
      add: "Should lisinopril 10 mg continue? It's on the medicine list, but the plan doesn't mention it.",
    },
  },
  {
    id: "deltoid",
    q: "What does deltoid mean?",
    answer: {
      kind: "answer",
      rows: [
        { text: "The deltoid is the muscle of the upper arm.", sources: [17] },
        { text: "It's where the flu shot went today: the left upper arm.", sources: [17] },
      ],
    },
    missing: {
      kind: "unknown",
      rows: [{ text: "That word is on a line missing from the photo, so Bridge can't read it. Retake the photo to see it.", sources: [17] }],
    },
  },
  {
    id: "watch",
    q: "What should we watch for?",
    answer: {
      kind: "answer",
      rows: [
        { text: "Low blood sugar: shaky, sweaty or confused. If that happens, eat sugar, then check again.", sources: [14, 15] },
        { text: "Call 911 for chest pain, trouble breathing or fainting.", sources: [16] },
      ],
    },
  },
  {
    id: "next",
    q: "When is the next visit?",
    answer: {
      kind: "answer",
      rows: [
        { text: "In about 3 months. Nothing is booked: the note gives no date, so call the clinic to book, (408) 555-0142.", sources: [18, 23, 38] },
        { text: "Lab work comes first: an A1c (blood sugar over about 3 months) and a BMP (a basic blood test for kidneys and salts).", sources: [18] },
      ],
    },
    missing: {
      kind: "answer",
      rows: [
        { text: "Page 2 says: return in about 3 months, with lab work before the visit. Nothing is booked, so call the clinic, (408) 555-0142.", sources: [23, 38] },
        { text: "Which lab tests is on a line missing from the photo. Retake the photo to see it.", sources: [18] },
      ],
    },
  },
  {
    id: "worse",
    q: `${cap(p.is)} ${p.subj} getting worse?`,
    answer: {
      kind: "refusal",
      rows: [{ text: "I can only explain what the note says. Whether someone is getting better or worse is a question for their doctor.", sources: [] }],
      add: `${cap(p.is)} ${p.subj} getting worse?`,
    },
  },
  {
    id: "chest",
    q: `${cap(p.subj)} ${p.has} chest pain. What do we do?`,
    answer: {
      kind: "urgent",
      rows: [{ text: "The note says to call 911 for chest pain, trouble breathing or fainting.", sources: [16] }],
    },
  },
];
}

/** Case 1 as recorded (she). */
export const chatItems = chatFor("she");

/** The answer to show: the photo's missing lines change two of them. */
export function answerFor(item: ChatItem, missing: boolean): ChatAnswer {
  return missing && item.missing ? item.missing : item.answer;
}
