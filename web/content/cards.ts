// The card carousel after How it works (docs/SCOPE-landing-rest.md). Ryan writes the final words;
// these are drafts. Mini windows use Case 1 facts only. The Vietnamese and Spanish lines are the
// voice check's "1-dose" scripts (scripts/voice_check.py), which are the two audio clips in
// public/audio, shown with numerals as the screen rule requires. They still need the native
// speaker check.

export const cardsSection = {
  title: "A closer look",
  hint: "Keep scrolling to browse. Open any card for more.",
};

export type CardId = "readers" | "older-adults" | "languages" | "safety" | "urgent" | "case-study";

export const cards: {
  id: CardId;
  title: string;
  hook: string;
  body: string[];
  points?: string[];
}[] = [
  {
    id: "readers",
    title: "One visit, three readers",
    hook: "One note, and three people who each need something different from it.",
    body: ["Bridge reads the note once and writes for each person in the family."],
    points: [
      "You: the plain summary, in English. You confirm any word Bridge couldn't read.",
      "A caregiver: decides what gets shared, with 10 seconds to undo.",
      "Your loved one: short cards in their own language, read aloud.",
    ],
  },
  {
    id: "older-adults",
    title: "For older adults",
    hook: "Short, in their own language, and read aloud.",
    body: ["Your loved one's screen is built to feel familiar and never rush them."],
    points: [
      "Their name and their language at the top.",
      "One medicine per card, three short lines at most.",
      "Named times like “with dinner”, never “BID”.",
      "Big buttons, and audio under 20 seconds.",
    ],
  },
  {
    id: "languages",
    title: "Languages and voice",
    hook: "Vietnamese and Spanish, checked both ways.",
    body: [
      "The audio spells numbers out as words, while the screen keeps the numerals.",
      "A second AI model translates each card back to English, so the family can see what it says.",
      "Every card says it's an AI translation, not reviewed by a translator.",
    ],
  },
  {
    id: "safety",
    title: "Safety",
    hook: "It never guesses, and it always shows where a line came from.",
    body: ["Bridge explains the note. It never diagnoses or adds advice the doctor didn't give."],
    points: [
      "Never guess: you confirm any unclear word. A missing part of the page is flagged, so you can retake the photo or continue.",
      "Every claim is sourced, down to the note's line numbers.",
      "A caregiver approves before anything is shared, with 10 seconds to undo.",
      "The 911 warning is never held behind any step.",
    ],
  },
  {
    id: "urgent",
    title: "When it's urgent",
    hook: "Some things can't wait for a summary.",
    body: [
      "If the note lists emergency signs, the 911 banner shows right away, before the summary and before anyone approves.",
      "It's the only red Bridge ever uses.",
      "When a translated line doesn't check out, Bridge holds just that line and suggests an interpreter.",
    ],
  },
  {
    id: "case-study",
    title: "The case study",
    hook: "How Bridge was researched, tested and built.",
    body: [
      "A portfolio project by Ryan Hang, built to learn AI product engineering and design. Every note is synthetic, and the pass marks were written before any model ran.",
    ],
    // Real numbers only, from content/process.ts and the records it lists.
    points: [
      "Research: older adults hold about 2 to 3 items at once, so cards cap at 3 lines.",
      "19 hard checks, each must pass every time.",
      "Bake-off: Claude vs Gemini, in Vietnamese and Spanish.",
      "Blind scoring: 88% agreement, and it caught a wrong-patient bug.",
      "29 mistakes logged so far, each now a test.",
      "9 voices heard by ear, on a phone.",
    ],
  },
];

/** Strings inside the mini windows. Case 1 only. */
export const mini = {
  // Small labels around the fragments.
  labels: {
    family: "For the family",
    sameNote: "same note",
    baAudio: "Play the Vietnamese audio for this card",
    cardLanguage: "Card language",
    audio: (language: string) => `Play the ${language} audio for this card`,
    summaryLine: "Summary line",
    theNote: "The note",
    urgentFirst: "Shown first, before anything else",
    urgentAria: "911 warning",
    emergency: "Emergency",
    bakeoff: "Bake-off, final prompt",
  },
  // The case study card's three numbers (from content/process.ts and the records it lists).
  caseStats: [
    ["19", "hard checks"],
    ["88%", "blind agreement"],
    ["29", "mistakes logged"],
  ],
  family: {
    line: "Metformin goes up to 500 mg twice a day, with breakfast and dinner.",
    source: "From note, lines 11 to 12",
    lines: [11, 12], // highlighted in the "Safety" card's note excerpt
  },
  ba: {
    // No pill count: Case 1 never gives one. The audio clips below still say "một viên" /
    // "una pastilla" and need regenerating before launch.
    line: "Bà uống thuốc tiểu đường 500 mg với bữa cơm chiều.",
    eyebrow: "Bà ơi, đổi thuốc",
    title: "Metformin 500 mg",
  },
  languages: {
    vi: {
      label: "Tiếng Việt",
      line: "Bà uống một viên thuốc tiểu đường 500 mg với bữa cơm chiều.",
      notice: "Bản dịch AI, chưa có người phiên dịch xem lại.",
      play: "Nghe",
      pause: "Dừng",
      audio: "/audio/vi-metformin-evening.mp3",
    },
    es: {
      label: "Español",
      line: "Tome una pastilla para la diabetes de 500 mg con la cena.",
      notice: "Traducción hecha por IA, sin revisión de un traductor.",
      play: "Escuchar",
      pause: "Pausa",
      audio: "/audio/es-metformin-evening.mp3",
    },
    back: "Take one 500 mg diabetes pill with dinner.",
    backLabel: "Back to English",
  },
  sourceNote: [
    { n: 10, text: "HTN - well controlled. Cont amlodipine 5 mg PO daily." },
    { n: 11, text: "DM2 - not at goal. Increase metformin 500 mg PO daily" },
    { n: 12, text: "  -> 500 mg PO BID w/ meals." },
    { n: 13, text: "Meds: amlodipine 5mg, metformin 500mg, lisinopril 10mg" },
  ],
  urgent: {
    banner: "Call 911 for chest pain, trouble breathing or fainting.",
    action: "Call 911",
    source: "From note, line 16",
  },
};
