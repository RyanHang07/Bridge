// Hero copy and demo content, in one place so Ryan can edit it.
//
// Hard rule (docs/HANDOFF-hero.md): everything inside the mock UI comes from Case 1
// (test-data/case1.txt) and its answer key (docs/claude-docs/research-visit-notes.md).
// A changed dose or number is a hard fail. Explain, never diagnose.

/** Headline and subline. Ryan writes the final words. */
export const hero = {
  headline: "The visit's over. Now everyone understands it.",
  subline:
    "Bridge turns a photo of the doctor's note into a plain summary for the family, and medicine cards for your loved one in their own language.",
} as const;

export const nav = [
  { label: "How it works", href: "#how-it-works" },
  { label: "For older adults", href: "#for-older-adults" },
  { label: "Safety", href: "#safety" },
  { label: "Case study", href: "#case-study" },
] as const;

/** The nav's button on phones, where the links fold into a menu. */
export const navMenu = { open: "Menu", close: "Close" } as const;

/** Case 1, page 1, lines 1 to 19 as typed (the note photo in the upload step). */
export const noteLines = [
  "SYNTHETIC",
  "Eastside Family Medicine - Office Visit 11/18/26",
  "Pt: Tran Thi Lan  DOB 03/02/1948   Provider: M. Rivera MD",
  "Interp: Vietnamese, phone, ID #48213. Dtr present.",
  "S: 78F f/u HTN, DM2. c/o fatigue x2 wks. Pt denies CP/SOB.",
  "O: BP 138/84  HR 76  Wt 118 lb",
  "   A1c 8.4 (prior 7.6)",
  "   Urine microalb neg. Foot exam unremarkable.",
  "A/P:",
  " HTN - well controlled. Cont amlodipine 5 mg PO daily.",
  " DM2 - not at goal. Increase metformin 500 mg PO daily",
  "   -> 500 mg PO BID w/ meals.",
  " Meds: amlodipine 5mg, metformin 500mg, lisinopril 10mg",
  " Hypoglycemia sx reviewed: shaky, sweaty, confused -> eat",
  "   sugar, recheck.",
  " RTC/911: CP, SOB, syncope.",
  " Flu vaccine given today, L deltoid.",
  " f/u 3 mo, A1c + BMP prior.",
  "Pt seen and examined. >50% of 25 min visit spent counseling.",
] as const;

/** Mom's phone. */
export const phone = {
  newVisit: {
    eyebrow: "Bridge · New visit",
    title: "Add the visit note",
    slot: "Take a photo of the note",
    fileName: "visit-note.jpg",
    reading: "Reading the note",
  },
  // The planted unclear word from the answer key: line 17, "Flu vaccine given today, L deltoid".
  wordCheck: {
    eyebrow: "One word to check",
    title: "Did the note say...?",
    lineBefore: "Flu vaccine given today, L",
    unclearWord: "deltoid",
    lineAfter: ".",
    choices: ["deltoid", "dental", "Other"],
    picked: "deltoid",
    microcopy: "Bridge never guesses. You decide.",
    source: "From note, line 17",
    confirmed: "Confirmed: deltoid",
  },
} as const;

/** The family summary in the app window (streams in, then the demo rests here). */
export const summary = {
  windowTitle: "Bridge · Tran Thi Lan",
  title: "Today's visit, in plain words",
  subtitle: "Dr. Rivera, Eastside Family Medicine, November 18",
  rows: [
    {
      text: "Metformin goes up to 500 mg twice a day, with breakfast and dinner.",
      source: "From note, lines 11 to 12",
      tag: "New this visit",
    },
    {
      text: "Why: the 3-month blood sugar average rose from 7.6 to 8.4.",
      source: "From note, line 7",
    },
    {
      text: "Flu shot given today in the left upper arm.",
      source: "From note, line 17",
    },
    {
      // Flagged, never resolved: the paper can't show lisinopril was stopped.
      text: "To check: is your loved one still taking lisinopril?",
      source: "From note, line 13",
      question: true,
    },
  ],
} as const;

/**
 * How it works: five steps, each a window on the left text and a screen on Mom's phone
 * (design/motion-picks.md, "moving window" v3). Case 1 facts only.
 * Bà's step follows the answer key (the new evening dose with dinner, plus the low sugar signs),
 * with no pill count: Case 1 gives none (docs/SUCCESS.md output rules). Her screen shows numerals (audio spells them out) and the translation label.
 * The Vietnamese still needs the native speaker check (CLAUDE.md, hero decision).
 */
export const howItWorks = {
  title: "How it works",
  steps: [
    {
      label: "01 · Upload",
      name: "How it works", // shown in the chapter title's place while this step is on
      title: "Snap the visit note.",
      body: "One photo, right after the appointment. Bridge reads every line.",
    },
    {
      label: "02 · Confirm",
      name: "Confirm", // shown in the chapter title's place while this step is on
      title: "One unclear word? You decide.",
      body: "Bridge stops instead of guessing, and asks you.",
    },
    {
      label: "03 · Explain",
      name: "Explain", // shown in the chapter title's place while this step is on
      title: "Plain English, every line sourced.",
      body: "A summary for the family, each claim tied to the note.",
    },
    {
      label: "04 · Approve",
      name: "Approve", // shown in the chapter title's place while this step is on
      title: "A caregiver says yes, with 10 seconds to undo.",
      body: "Nothing reaches your loved one without that yes.",
    },
    {
      label: "05 · Listen",
      name: "Listen", // shown in the chapter title's place while this step is on
      title: "In their language, at their pace.",
      body: "Your loved one gets one medicine per card, read aloud in Vietnamese or Spanish.",
    },
  ],
  explain: {
    eyebrow: "For the family",
    button: "Send to a caregiver to review",
  },
  approve: {
    eyebrow: "Caregiver review",
    title: "Send to your loved one?",
    medicine: "Metformin 500 mg",
    take: "Uống 500 mg với bữa cơm chiều",
    source: "From note, lines 11 to 12",
    button: "Sharing in 10 s · Undo",
  },
  ba: {
    eyebrow: "Bà ơi, đổi thuốc",
    title: "Metformin 500 mg",
    lines: [
      { label: "Uống", text: "500 mg với bữa cơm chiều." },
      { label: "Nếu run, vã mồ hôi hoặc lú lẫn", text: "ăn chút đồ ngọt rồi đo lại đường." },
    ],
    label: "Bản dịch AI, chưa có người phiên dịch xem lại.",
    listen: "Nghe",
  },
} as const;
