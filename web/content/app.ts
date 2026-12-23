// Copy for the app screens and the designs board. Edit words here, not in components.
// Case 1 only.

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
/** Your side's steps, shown at the top right on desktop so you always know where you are. */
export const yourSteps = {
  label: "Your steps",
  names: ["Set up", "Add the note", "Read it", "Review", "Approve"],
  now: (i: number, n: number, name: string) => `Step ${i + 1} of ${n}: ${name}`,
  done: "All steps done",
  before: (n: number) => `${n} steps`,
  count: (i: number, n: number) => `${i + 1} of ${n}`,
};

/** The scope screen. */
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

/** Upload. */
export const upload = {
  eyebrow: "New visit",
  title: "Add the visit note",
  slot: "Take a photo of the note",
  slotHint: "Both pages, flat, in good light",
  demoNote: "Use the demo note",
  reading: "Reading the note",
  fileName: "visit-note.jpg",
  demoSlot: "The demo note, 2 pages",
  demoSlotHint: "Made up for this demo, so there's no real patient in it.",
  tryMissing: "Try a photo with a part missing",
};

/**
 * Part of the page may be missing. Bridge flags it and lets you continue;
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

/** Progress, replayed from a recorded run (never a fake delay). */
export const progress = {
  eyebrow: "Working on it",
  title: "Reading the visit note",
  replay: "Replay of a recorded run",
  // Visitors tap through the recorded steps, or skip. Skip never skips the word check.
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

/** You confirm the planted unclear word (line 17). "Other" opens a text field. */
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

/** The split view. */
export const split = {
  moreFlags: (n: number) => `${n} more ${n === 1 ? "thing" : "things"} to ask the clinic`,
  eyebrow: "Today's visit",
  title: "Today's visit, in plain words",
  subtitle: "Dr. Rivera, Eastside Family Medicine, November 18",
  forFamily: "For the family",
  moreSummary: (titles: string[], n: number) => `More from the visit: ${titles.join(" and ")} (${n})`,
  forBa: "For your loved one",
  note: "The note",
  noteHint: "Tap a sentence to see its line. Tap a line to see what used it.",
  newTag: "New this visit",
  flagsTitle: "To check before sharing",
  safety: "Check first",
  question: "Ask the clinic",
  tabs: ["Summary", "Cards", "Note"],
  /** Desktop, in the app: one area at a time, chosen across the top. */
  deskTabs: { summary: "Summary", ask: "Ask", share: "Before sharing" },
  shareHint: "What to check, and the cards your loved one will get. Then review the translation.",
  next: "Review the translation",
  emergencyTitle: "Call 911 for:",
  emergencyText: "chest pain, trouble breathing, or fainting.",
};

/** "Ask about this note" on your side. Demo mode: recorded answers, typing off. */
export const chat = {
  tab: "Ask",
  title: "Ask about this note",
  intro: "Ask what the note says. Bridge answers only from the note, with the line it came from.",
  recorded: "Recorded answers from the demo note",
  suggested: "Questions to try",
  followUps: "Ask next",
  more: (n: number) => `${n} more`,
  allAsked: "That's every recorded question for this note.",
  typingOff: "Try your own note to ask anything",
  typingOffWhy: "Demo: pick a question above. These answers were recorded from the demo note.",
  typingOffHint: "Typing works with your own note and key.",
  ownKey: "/app/own",
  you: "You",
  add: "Add to questions",
  added: "On your questions for the clinic",
  saved: (n: number) => `${n} ${n === 1 ? "question" : "questions"} for the clinic`,
  urgentTitle: "Call 911 for:",
  urgentText: "chest pain, trouble breathing, or fainting.",
  urgentLines: [16],
  urgentAbove: "Call 911 for chest pain, trouble breathing, or fainting. The 911 card is at the top of the page.",
  sourceShow: "Show the note line",
  notRead: "Not read: missing from the photo",
  refusalTag: "Bridge explains, it doesn't judge",
  ready: "Bridge is ready",
};

/** The review: check the translation. */
export const verify = {
  eyebrow: "Your review",
  title: "Review the translation",
  body: "A second AI put the card back into English. Check that it says what the note says.",
  /** What can be changed, and where. Bridge has no free editing: changed words would be unchecked. */
  change: {
    label: "What you can change:",
    tricky: "the tricky words here, and the amlodipine time on the next screen.",
    none: "the amlodipine time, on the next screen. This card has no tricky words.",
  },
  backBy: { vi: "Back in English, by Claude", es: "Back in English, by Gemini" } as Record<Lang, string>,
  original: { vi: "Tiếng Việt", es: "Español" } as Record<Lang, string>,
  english: "In English",
  high: "Matches the note",
  low: "Tricky term",
  useFallback: "Use the plainer words",
  keep: "Keep as is",
  hear: "Hear the card",
  hearStop: "Pause",
  hearHint: "The same voice your loved one hears",
  sources: "On MedlinePlus",
  next: "Go to approval",
  pickFirst: "Pick the words first",
  more: "Learn more",
};

/** The caregiver's approval, with a 10 second undo. A card with no time set stays held. */
export const approve = {
  eyebrow: "A caregiver decides",
  title: "Share with your loved one?",
  body: "You're approving that it gets shared. The translation is by AI and not reviewed by a translator.",
  ready: "Ready to share",
  held: "Held back",
  notShared: "Not shared:",
  heldWhy: "The note doesn't say when to take it. It stays here until a caregiver sets a time.",
  items: { metformin: "Metformin 500 mg", lowSugar: "Low blood sugar steps", emergency: "When to call 911", flu: "Flu shot today", amlodipine: "Amlodipine 5 mg" },
  button: (n: number) => `Approve and share ${n} cards`,
  /** Setting the held card's time: the caregiver picks, code adds the words. Bridge never picks. */
  time: {
    ask: "When do they take it?",
    hint: "Check the pill bottle or their routine. Bridge never picks a time.",
    labels: { morning: "Morning", noon: "Noon", evening: "Evening", bedtime: "Bedtime" },
    set: (when: string) => `Time set by a caregiver: ${when}.`,
    fixed: "Added in Bridge's fixed words, not by AI.",
    item: (when: string) => `Amlodipine 5 mg, ${when}`,
  },
  undoTitle: "Sharing soon",
  undoBody: (s: number) => `Goes out in ${s} seconds. You can still stop it.`,
  undo: "Undo",
  sharedTitle: "Shared with your loved one",
  sharedBody: "Demo: this stays in your browser. Nothing was really sent.",
  seeTheirs: "See their screen",
  seconds: 10,
};

/** A short update for the family chat, and the questions for the next visit. Never sent by Bridge. */
export const familyUpdate = {
  title: "Update the family",
  body: "This is the exact message. Copy it or share it to your family chat. Bridge never sends it.",
  heading: (name: string) => (name ? `${name}'s visit with Dr. Rivera, November 18` : "Visit with Dr. Rivera, November 18"),
  notRead: "Not read: that part of the page was missing from the photo.",
  footer: "From Bridge: an AI summary of the visit note. The numbers in brackets are note lines. If anything looks off, check the note or ask the clinic.",
  copy: "Copy the message",
  share: "Share",
  copied: "Copied. Paste it into your family chat.",
  failed: "Couldn't copy here. Select the message and copy it yourself.",
  questions: {
    title: "Questions for the next visit",
    body: "Kept on this device. In the demo, only until you leave the page.",
    heading: "Questions for the next visit with Dr. Rivera",
    copy: "Copy the questions",
    copied: "Copied. Bring them to the visit.",
    empty: "No questions saved. Add them from Ask.",
  },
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
    /** A card that didn't change this visit (amlodipine, once its time is set). */
    same: string;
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
    same: "Không đổi",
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
    same: "Sin cambios",
    preview: "Preview: what your loved one sees after a caregiver approves",
    again: "Ver otra vez",
  },
};

/** The board's own words. */
export const board = {
  title: "Bridge designs",
  sub: "Screens, components and the talking logo. Case 1, synthetic.",
  view: { label: "View", options: [{ value: "phone", label: "Phone" }, { value: "desktop", label: "Desktop" }] },
  perspective: { label: "Perspective", options: [{ value: "family", label: "Family" }, { value: "ba", label: "Loved one" }] },
  language: { label: "Their language", options: [{ value: "vi", label: "Tiếng Việt" }, { value: "es", label: "Español" }] },
  sections: [
    { id: "screens", label: "Screens" },
    { id: "components", label: "Components" },
    { id: "talking-logo", label: "Talking logo" },
  ],
};

/** Questions for the clinic. */
export const clinic = {
  title: "Questions for the clinic",
  body: "Started from what Bridge flagged, plus what you added. Change them to your own words.",
  from: { flag: "From the note", chat: "You added this", check: "From the translation check" },
  byHand: "Added by hand for the demo: the AI didn't flag this one.",
  line: (lines: number[]) => (lines.length === 1 ? `Line ${lines[0]}` : `Lines ${lines.join(", ")}`),
  edit: "Edit",
  save: "Save",
  cancel: "Cancel",
  remove: "Remove",
  removed: (n: number) => `Removed (${n})`,
  restore: "Restore",
  empty: "No questions yet. Add one from the chat, or restore one below.",
  label: (q: string) => `Question: ${q}`,
};

/** Interpreter handoff, when a back-translation is weak. Only that line is held. */
export const handoff = {
  held: "Held: this line won't be shared",
  text: "This one matters too much to guess. Ask for an interpreter at the next visit.",
  added: "Added to your questions for the clinic.",
  approve: (card: string) => `${card} · the "For" line`,
  approveWhy: "Needs an interpreter. The rest of the card is shared, with no voice.",
  exampleTag: "Example, not from this note",
  example:
    "When a line comes back weak, Bridge holds only that line: \"This one matters too much to guess. Ask for an interpreter at the next visit.\" The rest of the card still goes through.",
  /** On their card, in their language, where the held line would be. */
  their: { vi: "Dòng này chờ người phiên dịch.", es: "Esta línea espera a un intérprete." },
};

/** On their 911 card, the word to say, and the caregiver ping after a tap (simulated in the demo). */
export const call911 = {
  say: {
    vi: { lead: "Nói bằng tiếng Anh:", word: "Vietnamese", after: "Họ sẽ nối người phiên dịch." },
    es: { lead: "Diga en inglés:", word: "Spanish", after: "Le comunicarán con un intérprete." },
  },
  ask: { vi: (n: string) => `Báo cho ${n} biết nhé?`, es: (n: string) => `¿Avisarle a ${n}?` },
  text: { vi: "Nhắn tin", es: "Enviar mensaje" },
  notNow: { vi: "Để sau", es: "Ahora no" },
  ready: { vi: "Tin nhắn đã soạn sẵn.", es: "El mensaje está listo." },
  simulated: "Simulated. No call or message was sent.",
  seeYours: "See the caregiver's phone",
  /** The pre-written text, from their own phone: one line in their language, then English. Says "tapped", never "called". */
  message: {
    vi: (name: string, time: string) => `${name} đã bấm Gọi 911 lúc ${time}.`,
    es: (name: string, time: string) => `${name} tocó Llamar al 911 a las ${time}.`,
    en: (name: string, time: string) => `${name} tapped Call 911 at ${time}. Bridge can't tell if the call went through. Please call now.`,
  },
  from: (name: string) => `Text from ${name}'s phone`,
  gotIt: "Got it",
  fallbackName: { vi: "người chăm sóc", es: "su cuidador" },
};
