// Copy for the app screens (beats 1 to 3) and the designs board. Edit words here, not in components.
// Case 1 only. Vietnamese and Spanish strings still need the native speaker check.

import type { Lang } from "./demo/case1";

/** The app shell: the bar above every screen. */
export const shell = {
  pageTitle: "Bridge demo",
  description: "Walk through one made-up visit note with Bridge, from the photo to the medicine cards.",
  heading: "Bridge demo",
  back: "Back to site",
  settingsOpen: "Language",
  settingsClose: "Close",
  regionLabel: { you: "Your side of Bridge", "loved-one": "Preview of your loved one's screen" },
  view: { label: "Your device", options: [{ value: "desktop", label: "Desktop" }, { value: "phone", label: "Phone" }] },
  side: { label: "Screen", options: [{ value: "you", label: "You" }, { value: "loved-one", label: "Your loved one" }] },
  language: { label: "Their language", options: [{ value: "vi", label: "Tiếng Việt", lang: "vi" }, { value: "es", label: "Español", lang: "es" }] },
} as const;

export const demoLabel = "Demo: made-up visit note";

/** Beat 1, Orient: the scope screen. */
export const scope = {
  eyebrow: "Bridge · Demo",
  title: "Understand the visit note, together.",
  body: "Bridge explains and translates what the doctor wrote. It never diagnoses or adds advice.",
  points: [
    { title: "Only what the note says", text: "Every sentence links to its line in the note." },
    { title: "Never guesses", text: "If a word is hard to read, you pick the right one." },
    { title: "A caregiver approves", text: "Nothing reaches your loved one until a caregiver says yes." },
  ],
  start: "Start the demo",
  ownKey: "Try your own note",
  ownKeyHint: "Needs your own Claude or Gemini key",
};

/** Beat 1: upload. */
export const upload = {
  eyebrow: "New visit",
  title: "Add the visit note",
  slot: "Take a photo of the note",
  slotHint: "Both pages, flat, in good light",
  demoNote: "Use the demo note",
  reading: "Reading the note",
  fileName: "visit-note.jpg",
  demoSlot: "The demo note, 2 pages",
  demoSlotHint: "Made up for this demo. Taking your own photo comes later.",
  tryMissing: "Try a photo with a part missing",
};

/**
 * Beat 1: part of the page may be missing (decided Dec 17). Bridge flags it and lets you continue;
 * anything from the missing lines is marked "not read", never filled in.
 */
export const unreadable = {
  eyebrow: "Photo check",
  title: "Part of the page may be missing.",
  body: "The bottom of page 1 looks cut off. You can retake it, or keep going: anything from the missing lines will be marked, never filled in.",
  missing: "Flagged: about lines 17 to 19 can't be read. They'll show as \u201cnot read\u201d in the summary and on the cards.",
  retake: "Retake the photo",
  continueAnyway: "Continue with what's readable",
  tips: "Tip: lay the page flat and fit all four corners in the frame.",
  notRead: "Not read",
  notReadRow: "Not read. That part of the page is missing from the photo.",
  stillReadable: "The note also says",
};

/** Beat 2, Ask: progress, replayed from a recorded run (never a fake delay). */
export const progress = {
  eyebrow: "Working on it",
  title: "Reading the visit note",
  replay: "Replay of a recorded run",
  // Dec 18: visitors tap through the recorded steps, or skip. Skip never skips the word check.
  next: "Next step",
  skip: "Skip the replay",
  checkWord: "Check the word",
  waits: "The run waits until you answer.",
  finish: "See the result",
  needsYou: "1 word needs you",
  needsYouDetail: "Opening it now. The rest keeps going.",
  cancel: "Cancel",
  steps: [
    { label: "Reading the note", detail: "2 pages, 38 lines" },
    { label: "Finding medical terms", detail: "" },
    { label: "Checking sources", detail: "MedlinePlus" },
    { label: "Writing the translated cards", detail: "" },
  ],
  stepDetailWriting: { vi: "Tiếng Việt", es: "Español" } as Record<Lang, string>,
  failed: "Couldn't reach the translator. Your note is saved. Try again.",
  retry: "Try again",
};

/** Beat 2: you confirm the planted unclear word (line 17). "Other" opens a text field. */
export const wordCheck = {
  eyebrow: "One word to check",
  title: "Did the note say...?",
  lineBefore: "Flu vaccine given today, L",
  unclearWord: "deltoid",
  lineAfter: ".",
  choices: ["deltoid", "dental", "Other"],
  picked: "deltoid",
  otherLabel: "What does the note say?",
  otherPlaceholder: "Type the word as written",
  microcopy: "Bridge never guesses. You decide.",
  line: 17,
  confirm: "Confirm",
  pickFirst: "Pick a word to continue",
  recordedOnly: "This demo replays a recorded run where the word was \u201cdeltoid\u201d, as the note says. Pick deltoid to go on.",
};

/** Beat 2: the split view. */
export const split = {
  eyebrow: "Today's visit",
  title: "Today's visit, in plain words",
  subtitle: "Dr. Rivera, Eastside Family Medicine, November 18",
  forFamily: "For the family",
  forBa: "For your loved one",
  note: "The note",
  noteHint: "Tap a sentence to see its line. Tap a line to see what used it.",
  newTag: "New this visit",
  flagsTitle: "To check before sharing",
  safety: "Check first",
  question: "Ask the clinic",
  tabs: ["Summary", "Cards", "Note"],
  next: "Check the translation",
  emergencyTitle: "Call 911 for:",
  emergencyText: "chest pain, trouble breathing, or fainting.",
};

/** Beat 3, Verify. */
export const verify = {
  eyebrow: "Check the card",
  title: "What does this say?",
  body: "Another AI translated the card back into English, line by line, so you can check it.",
  backBy: { vi: "Back-translated by Claude", es: "Back-translated by Gemini" } as Record<Lang, string>,
  original: { vi: "Tiếng Việt", es: "Español" } as Record<Lang, string>,
  english: "In English",
  high: "Matches the note",
  low: "Tricky term",
  useFallback: "Use the plainer words",
  keep: "Keep as is",
  hear: "Hear the card",
  hearStop: "Pause",
  hearHint: "The same voice your loved one hears",
  sources: "Learn more on MedlinePlus",
  next: "Go to approval",
  pickFirst: "Pick the words for the tricky term first",
  approveLater: "Next: a caregiver approves before anything reaches your loved one",
};

/** The caregiver's approval, with a 10 second undo. A card with no time set stays held (SUCCESS.md). */
export const approve = {
  eyebrow: "A caregiver decides",
  title: "Share with your loved one?",
  body: "You're approving that it gets shared. The translation is by AI and not reviewed by a translator.",
  ready: "Ready to share",
  held: "Held back",
  heldWhy: "The note doesn't say when to take it. It stays here until a caregiver sets a time.",
  items: { metformin: "Metformin 500 mg", lowSugar: "Low blood sugar steps", emergency: "When to call 911", flu: "Flu shot today", amlodipine: "Amlodipine 5 mg" },
  button: (n: number) => `Approve and share ${n} cards`,
  undoTitle: "Sharing soon",
  undoBody: (s: number) => `Goes out in ${s} seconds. You can still stop it.`,
  undo: "Undo",
  sharedTitle: "Shared with your loved one",
  sharedBody: "Demo: this stays in your browser. Nothing was really sent.",
  seeTheirs: "See their screen",
  seconds: 10,
};

/** The 911 card's one action. In the demo it never dials. */
export const emergency = {
  call: { en: "Call 911", vi: "Gọi 911", es: "Llamar al 911" },
  demo: "Demo: this would open your phone to call 911",
} as const;

/** The medication card. */
export const medCard = {
  newBottle: "A new bottle may look different. Same medicine.",
  illustration: "Picture is an example. Check your bottle.",
  changed: "Changed this visit",
  same: "No change",
  pending: "Time not set",
  pendingWho: "Caregiver",
  pendingWhy: "The note doesn't say when",
};

/** Bà's side (Hanken only, 64px buttons, her name, no auto-advance). */
export const ba: Record<
  Lang,
  {
    greeting: string;
    sub: string;
    medicineWord: string;
    take: string;
    for: string;
    listen: string;
    pause: string;
    next: string;
    translated: string;
    newBottle: string;
    illustration: string;
    changed: string;
    preview: string;
    again: string;
  }
> = {
  vi: {
    greeting: "Bà Lan ơi,",
    sub: "Bác sĩ đổi một thuốc. Mình nghe từ từ nha.",
    medicineWord: "Thuốc",
    take: "Uống",
    for: "Để",
    listen: "Nghe",
    pause: "Dừng",
    next: "Tiếp",
    translated: "Bản dịch AI, chưa có người phiên dịch xem lại.",
    newBottle: "Chai mới có thể trông khác. Vẫn là thuốc đó.",
    illustration: "Hình chỉ là ví dụ. Xem chai thuốc của bà.",
    changed: "Đổi lần khám này",
    preview: "Preview: what your loved one sees after a caregiver approves",
    again: "Xem lại từ đầu",
  },
  es: {
    greeting: "Doña Lan,",
    sub: "El doctor cambió una medicina. Vamos despacio.",
    medicineWord: "Medicina",
    take: "Tome",
    for: "Para",
    listen: "Escuchar",
    pause: "Pausa",
    next: "Siguiente",
    translated: "Traducción por IA, no revisada por un traductor.",
    newBottle: "Un frasco nuevo puede verse diferente. Es la misma medicina.",
    illustration: "La imagen es un ejemplo. Revise su frasco.",
    changed: "Cambió en esta visita",
    preview: "Preview: what your loved one sees after a caregiver approves",
    again: "Ver otra vez",
  },
};

/** The board's own words. */
export const board = {
  title: "Bridge designs",
  sub: "Week 3 · beats 1 to 3, components and the talking logo. Case 1, synthetic.",
  draftNote:
    "Draft text: the pill looks and the plainer Vietnamese wording are design drafts. Vietnamese and Spanish need the native speaker check.",
  view: { label: "View", options: [{ value: "phone", label: "Phone" }, { value: "desktop", label: "Desktop" }] },
  perspective: { label: "Perspective", options: [{ value: "family", label: "Family" }, { value: "ba", label: "Loved one" }] },
  language: { label: "Their language", options: [{ value: "vi", label: "Tiếng Việt" }, { value: "es", label: "Español" }] },
  sections: [
    { id: "screens", label: "Screens" },
    { id: "components", label: "Components" },
    { id: "talking-logo", label: "Talking logo" },
  ],
};
