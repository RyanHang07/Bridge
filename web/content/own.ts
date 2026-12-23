// Copy for own-key mode (/app/own). Edit words here, not in components.

import type { CheckFail } from "@/lib/own/ask";
import type { ErrorKind, Provider } from "@/lib/own/providers";
import type { Hold, Lang, Warning } from "@/lib/own/pipeline";

export const providerName: Record<Provider, string> = { anthropic: "Claude", google: "Gemini" };

export const own = {
  pageTitle: "Try your own note · Bridge",
  description: "Run Bridge on a made-up visit note with your own Claude or Gemini key.",
  heading: "Try your own note",
  back: "Back to the demo",
  label: "Made-up notes only",
  lock: "Lock keys",
  region: { you: "Your side of Bridge", "loved-one": "Your loved one's screen" },

  keys: {
    eyebrow: "Your own key",
    title: "Add your AI keys",
    unlockTitle: "Unlock your keys",
    body: "Add one or both. With both, one AI writes the cards and the other checks them.",
    unlockBody: "They're saved in this browser, encrypted. Enter your passphrase to use them.",
    claude: "Claude key",
    claudeHint: "From platform.claude.com, under API keys",
    gemini: "Gemini key",
    geminiHint: "From aistudio.google.com, under API keys",
    passphrase: "Passphrase",
    passphraseHint: "At least 12 characters. It locks the keys in this browser and is never saved, so Bridge can't recover it.",
    again: "Passphrase again",
    save: "Check and save",
    saving: "Checking your keys",
    unlock: "Unlock",
    unlocking: "Unlocking",
    forget: "Forget my keys",
    forgetSure: "Yes, delete them from this browser",
    safetyTitle: "Where your keys go",
    safety: [
      "Encrypted in this browser. They never reach Bridge's server.",
      "Each key is sent only to its own provider, which charges your account for what you run, including the voice.",
      "While they're unlocked, someone using this computer could read them. Lock them or close the page when you're done.",
    ],
    needOne: "Add at least one key.",
    short: "Use at least 12 characters.",
    differ: "The two passphrases don't match.",
    wrong: "That passphrase didn't open the keys. Try again.",
    goOn: "Continue",
    notSaved: "This browser blocks saving, so your keys last only until you close the page.",
  },

  note: {
    eyebrow: "New visit",
    title: "Add a made-up note",
    warning: "Use a made-up note, not a real patient's. Bridge is a student project, and your note is sent to the AI provider.",
    mode: { label: "How to add it", options: [{ value: "text", label: "Paste text" }, { value: "photo", label: "Add photos" }] },
    text: "Note text",
    textHint: "One line of the note per line",
    sample: "Fill in a made-up example",
    photo: "Choose photos",
    photoHint: "Up to 4 pages, in order. JPG, PNG or WebP. Photo reading hasn't been tested as much as the rest, so compare the text with your page.",
    photoBad: "That photo couldn't be opened. Use a JPG, PNG or WebP.",
    remove: "Remove",
    page: (n: number) => `Page ${n}`,
    who: "Who is the note for?",
    whoHint: "Bridge stops if the note names someone else.",
    name: "Name",
    born: "Birth date, as the note writes it",
    language: "Their language",
    madeUp: "This note is made up",
    start: "Read the note",
    tooLong: "That's too long for one note. Try up to 20,000 characters.",
  },

  run: {
    eyebrow: "Working on it",
    title: "Reading the visit note",
    live: "Live run with your key",
    wait: "This can take a minute or two.",
    read: "Reading the photos",
    find: "Looking for 911 words",
    write: "Writing the summary and cards",
    check: "Translating the cards back",
    by: (p: Provider) => providerName[p],
    cancel: "Cancel",
    failed: "That step didn't finish.",
    retry: "Try again",
    changeNote: "Change the note",
    changeKeys: "Change my keys",
  },

  missing: {
    eyebrow: "Photo check",
    title: "Part of the page may be missing.",
    body: "You can retake it, or keep going: anything from the missing part is marked \u201cnot read\u201d, never filled in.",
    retake: "Retake the photo",
    go: "Continue with what's readable",
  },

  word: {
    eyebrow: (i: number, n: number) => `Word ${i} of ${n} to check`,
    title: "What does the note say here?",
    other: "Something else",
    photo: "Look at the photo",
    otherLabel: "Type it as the note writes it",
    cant: "I can't read it either",
    cantHint: "It will be marked \u201cnot read\u201d, and any card that uses this line is held back.",
    microcopy: "Bridge never guesses. Check the paper note.",
    confirm: "Confirm",
    pick: "Pick one to continue",
  },

  stopped: {
    eyebrow: "Stopped",
    title: "Bridge didn't make any cards",
    body: "Check the reason below, then change the note or the name.",
    none: "The AI found nothing in this note to put on a card or in the summary.",
    notNote: "This doesn't look like a visit note.",
  },

  results: {
    title: "The visit, in plain words",
    subtitle: "From your note",
    emergency: "Call 911 if any of these are happening now:",
    /** When code knows no plain word for the sign, the note's own line carries it. */
    emergencyNoWords: "This note mentions 911. If what it describes is happening now, call 911.",
    emergencyLine: (n: number) => `Note line ${n}:`,
    noSummary: "No summary came back for this note. Read the note and the cards.",
    held: "Held back",
    flags: "To check before sharing",
    noFlags: "The AI flagged nothing. Still check each card against the note.",
    unread: "Not read. Part of that line couldn't be read.",
    none: "No cards to check. This note has only a summary.",
    next: "Review the cards",
  },

  check: {
    eyebrow: "Your review",
    title: "Review the cards",
    body: "The English is translated back from each card. Compare it with the note, then decide.",
    /** What can be changed. No free editing: changed words would be unchecked. */
    canChange: { label: "What you can change:", text: "a missing time, and tricky words Bridge has plainer ones for. Hold back anything else that looks wrong." },
    /** The held Vietnamese term on a For line. */
    term: {
      use: "Use the plainer words",
      hint: "Only if the note says this medicine is for bringing blood sugar down. If not, leave the card held and ask an interpreter.",
      undo: "Go back to the original words",
      words: "Plainer words",
      set: "Plainer words added. They're Bridge's fixed words, not by AI. Check the card again.",
    },
    two: (writer: Provider, checker: Provider) => `Written by ${providerName[writer]}, translated back by ${providerName[checker]}`,
    one: (p: Provider) => `Weaker check: ${providerName[p]} wrote the cards and also checked them. Add the other key for a second opinion.`,
    original: { vi: "Tiếng Việt", es: "Español" } as Record<Lang, string>,
    back: "Back in English",
    noBack: "No translation came back.",
    labels: { use: "Use", for: "For", doctor: "Call the doctor if" },
    change: { new: "New medicine", dose_changed: "Dose changed", stopped: "Stopped" },
    note: "The note says",
    yes: "It matches",
    no: "Doesn't match",
    held: "Held back",
    /** Setting a time on a card the note gave none for. Named times only. */
    time: {
      ask: "When do they take it?",
      hint: "Check the pill bottle or their routine. Bridge never picks a time.",
      pending: "Time not set",
      who: "A caregiver sets this",
      why: "not in the note",
      set: (when: string) => `Time set by a caregiver: ${when}.`,
      fixed: "The time is added in Bridge's fixed words, not by AI. Check the card again.",
      labels: { morning: "Morning", noon: "Noon", evening: "Evening", bedtime: "Bedtime" },
    },
    saidNo: "Held back. Ask a professional interpreter about this card. The clinic can arrange one.",
    hold: {
      time: "The note doesn't say what time to take it. Set it from the bottle or their routine, or the card stays with you.",
      unread: "It uses a line that couldn't be fully read.",
      source: "It doesn't point to a real line in the note.",
      term: "\u201cHạ đường huyết\u201d can be read as \u201clow blood sugar\u201d, the opposite of what a medicine that lowers it is for.",
      back: "It couldn't be translated back. Ask a professional interpreter about this card.",
      numbers: "A number changed when it was translated back. Ask a professional interpreter about this card.",
    } as Record<Hold, string>,
    warning: (w: Warning) =>
      w.kind === "tricky"
        ? `Tricky term: \u201c${w.term}\u201d is also the usual word for ${w.also}. The English can look right and still be read the other way.`
        : `Compare with the note: ${w.numbers.join(", ")} isn't written in the lines this card points to.`,
    next: "Go to approval",
    left: (n: number) => `${n} ${n === 1 ? "card" : "cards"} left to check`,
  },

  /** Hearing a card. Same clip on both sides. */
  voice: {
    hear: "Hear it",
    making: "Making the voice",
    stop: "Pause",
    hint: "This is the AI voice your loved one hears. Check that the numbers sound right.",
    unsure: "No voice for this card: it has something the voice might say wrong. Read it to them.",
    noVoice: "No voice here: add a Gemini key, or use a device that has a voice for this language.",
    failed: "The voice didn't load. Try again, or read the card to them.",
  },

  approve: {
    button: (n: number) => `Approve and share ${n} ${n === 1 ? "card" : "cards"}`,
    none: "No cards are ready to share.",
    held: "Held back",
    timeHeld: "The note doesn't say what time to take it. Set it on the card check, or it stays with you.",
    sharedBody: "This stays in your browser. Nothing was really sent.",
    back: "Back to the cards",
    again: "Try another note",
  },

  /** "Ask about this note", live from your key. Not evaluated: the footer says so. */
  ask: {
    intro: "Ask what the note says. Bridge answers only from the note, with the line it came from. Each question is answered on its own.",
    label: "Your question about the note",
    placeholder: "For example: what changed at this visit?",
    send: "Ask",
    by: (name: string) => `Live answers from ${name}, checked by Bridge`,
    cancel: "Stop",
    thinking: "Bridge is getting an answer",
    ready: "Bridge is ready",
    waiting: (p: Provider) => `${providerName[p]} is reading the note. Bridge checks the answer before it shows.`,
    failed: "I couldn't check that answer against the note, so Bridge isn't showing it. Try asking another way, or check the note itself.",
    failedWhy: {
      lines: "It pointed to a line that isn't in the note.",
      numbers: "It had a number that its note lines don't show.",
      refusal: "It was meant to decline, but stated facts.",
      unread: "It used a line that wasn't read from the photo.",
    } as Record<CheckFail, string>,
    long: (n: number) => `Keep it under ${n} characters.`,
    footer: "Live answers from your key. Not evaluated: Bridge's code checks each answer's lines and numbers, nothing more.",
    urgent: "If this is happening now, call 911. The 911 card is on this page.",
    urgentTitle: "Call 911",
    urgentText: "for chest pain, trouble breathing, fainting, or anything that feels like an emergency.",
    heading: "Questions for the next visit",
  },

  theirs: {
    waiting: "Nothing here yet. Cards only arrive after a caregiver approves.",
    tag: "Shown only in this browser",
  },

  errors: {
    key: (p: Provider) => `${providerName[p]} didn't accept the key. Check that it's copied in full and still active.`,
    credit: (p: Provider) => `Your ${providerName[p]} account is out of credit.`,
    busy: (p: Provider) => `${providerName[p]} is busy, or your key hit its limit. Wait a minute, then try again.`,
    network: (p: Provider) => `Couldn't reach ${providerName[p]}. Check your connection.`,
    cutoff: (p: Provider) => `${providerName[p]}'s answer was cut off, so Bridge didn't use it. Try again, or use a shorter note.`,
    refused: (p: Provider) => `${providerName[p]} declined to answer. Try again, or change the note.`,
    format: (p: Provider) => `${providerName[p]}'s answer didn't pass Bridge's checks, so it wasn't used. Try again.`,
    other: (p: Provider) => `${providerName[p]} returned an error. Try again.`,
  } as Record<ErrorKind, (p: Provider) => string>,
} as const;

/** Labels on the loved one's cards that the demo doesn't need. "Use" fits drops and creams as well as pills. */
export const ownBa: Record<Lang, { use: string; callDoctor: string; wait: string; failed: string; change: Record<"new" | "dose_changed" | "stopped", string> }> = {
  vi: { use: "Dùng", callDoctor: "Gọi bác sĩ nếu", wait: "Chờ một chút", failed: "Chưa nghe được. Bấm lại nha.", change: { new: "Thuốc mới", dose_changed: "Đổi lần khám này", stopped: "Ngưng thuốc này" } },
  es: { use: "Use", callDoctor: "Llame al doctor si", wait: "Un momento", failed: "No se pudo oír. Toque otra vez.", change: { new: "Medicina nueva", dose_changed: "Cambió en esta visita", stopped: "Ya no la tome" } },
};

/** SYNTHETIC. A short made-up note, so anyone can try the run without writing one. */
export const sampleNote = {
  name: "Tran Thi Lan",
  born: "03/02/1948",
  text: `SYNTHETIC
Eastside Family Medicine - Office Visit 12/10/26
Pt: Tran Thi Lan  DOB 03/02/1948   Provider: M. Rivera MD
S: f/u DM2, HTN. Pt denies CP/SOB.
O: BP 134/80  HR 74   A1c 7.9 (prior 8.4)
A/P:
 DM2 - improving. Cont metformin 500 mg PO BID w/ meals.
 HTN - well controlled. Cont amlodipine 5 mg PO QAM.
 RTC/911: CP, SOB, syncope.
 f/u 3 mo.`,
};
