// Teach-back on the loved one's phone. SYNTHETIC, case 1.
//
// One picture question after each section their phone shows: Medicines (the metformin card) and
// Warnings (low blood sugar). Their phone has no "next steps" card: booking the visit is the family's job.
// Rules (AHRQ health literacy toolkit, Tool 5): 3 choices at most, never yes/no, about what they'll
// do, framed as checking Bridge's explanation. A wrong pick gets the same facts said another way, and
// the question again. Every fact comes from the card it follows (note lines in `lines`).
// No names or titles, so one recorded clip fits whoever set up the phone.

import type { Lang } from "./case1.ts";

export type Pic = "meals" | "morning" | "bedtime" | "sweet" | "sleep" | "water";
export type TeachId = "medicine" | "warning";
export type Choice = { id: string; pic: Pic; text: string; right?: true };
export type Teach = {
  id: TeachId;
  /** The section it checks, in English for your side. */
  section: string;
  lines: number[];
  question: string;
  choices: Choice[];
  /** The same facts, said another way, after a wrong pick. */
  again: string;
  thanks: string;
};

const intro = {
  vi: "Bridge hỏi một câu, để xem mình giải thích có rõ không nha.",
  es: "Una pregunta, para ver si Bridge lo explicó bien.",
} as const;

export const teachIntro = intro;

export const teach: Record<Lang, Record<TeachId, Teach>> = {
  vi: {
    medicine: {
      id: "medicine",
      section: "Medicines",
      lines: [11, 12],
      question: "Thuốc Metformin mới uống lúc nào?",
      choices: [
        { id: "meals", pic: "meals", text: "Sáng và tối, cùng bữa ăn", right: true },
        { id: "morning", pic: "morning", text: "Chỉ buổi sáng" },
        { id: "bedtime", pic: "bedtime", text: "Chỉ trước khi ngủ" },
      ],
      again: "Bridge nói lại nhé: uống 1 viên lúc ăn sáng, và 1 viên lúc ăn tối.",
      thanks: "Cảm ơn nha. Vậy là Bridge giải thích rõ rồi.",
    },
    warning: {
      id: "warning",
      section: "Warnings",
      lines: [14, 15],
      question: "Nếu thấy run, vã mồ hôi, lú lẫn, thì làm gì?",
      choices: [
        { id: "sweet", pic: "sweet", text: "Ăn đồ ngọt, rồi đo lại", right: true },
        { id: "sleep", pic: "sleep", text: "Đi ngủ" },
        { id: "water", pic: "water", text: "Uống nước lọc" },
      ],
      again: "Bridge nói lại nhé: khi run hay vã mồ hôi, ăn đồ ngọt, rồi đo đường lại.",
      thanks: "Cảm ơn nha. Vậy là Bridge giải thích rõ rồi.",
    },
  },
  es: {
    medicine: {
      id: "medicine",
      section: "Medicines",
      lines: [11, 12],
      question: "¿Cuándo va a tomar la metformina nueva?",
      choices: [
        { id: "meals", pic: "meals", text: "Con el desayuno y con la cena", right: true },
        { id: "morning", pic: "morning", text: "Solo en la mañana" },
        { id: "bedtime", pic: "bedtime", text: "Solo antes de dormir" },
      ],
      again: "Se lo digo de otra forma: 500 mg con el desayuno, y 500 mg con la cena.",
      thanks: "Gracias. Entonces Bridge lo explicó bien.",
    },
    warning: {
      id: "warning",
      section: "Warnings",
      lines: [14, 15],
      question: "Si tiembla, suda o se confunde, ¿qué va a hacer?",
      choices: [
        { id: "sweet", pic: "sweet", text: "Comer azúcar y medir su azúcar otra vez", right: true },
        { id: "sleep", pic: "sleep", text: "Irse a dormir" },
        { id: "water", pic: "water", text: "Tomar agua" },
      ],
      again: "Se lo digo de otra forma: si tiembla o suda, coma algo con azúcar. Después, vuelva a medir su azúcar en la sangre.",
      thanks: "Gracias. Entonces Bridge lo explicó bien.",
    },
  },
};

/** How a check went, for your side. Always about Bridge's explanation, never a score of the person. */
export type TeachResult = "first" | "again" | "skipped";
export const teachYours = {
  title: "How well Bridge explained it",
  body: "From the questions on their phone. It checks Bridge's explanation, not them.",
  result: { first: "Clear the first time.", again: "Bridge said it another way, then it was clear.", skipped: "They moved on without answering." } as Record<TeachResult, string>,
  waiting: "Not asked yet.",
};

/** The clip for each question and each "said another way", recorded with the card voices. */
export const teachAudio = (lang: Lang, id: TeachId, part: "ask" | "again") => `/audio/${lang}-teach-${id}-${part}.mp3`;
