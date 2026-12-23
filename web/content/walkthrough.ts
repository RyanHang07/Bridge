// The walkthrough: who does what, in order, and what the viewer reads while it happens.
// It taps the app's real buttons (each `tap` is a data-tap attribute on one), so what it shows is
// what a person would get. When the button isn't in a layout, it shows the matching data-show part.
// `hold` is reading time in ms before the tap. Edit words here.

export type Tap = { tap: string; hold: number; say: string };

/** The whole trip, as the viewer sees it. `who` matches the app's two sides. */
export const chapters = [
  { who: "loved-one", title: "Set up" },
  { who: "you", title: "Add the note" },
  { who: "you", title: "Check one word" },
  { who: "you", title: "Read it plainly" },
  { who: "you", title: "Review the translation" },
  { who: "you", title: "Approve" },
  { who: "loved-one", title: "They read and listen" },
] as const;

export type Beat = { chapter: number; say: string; taps: Tap[] };

export const beats: Record<string, Beat> = {
  scope: { chapter: 0, say: "It starts once, before any visit: their phone and yours connect.", taps: [{ tap: "start", hold: 2600, say: "It starts once, before any visit: their phone and yours connect." }] },
  setup: { chapter: 0, say: "First, their phone is set up.", taps: [{ tap: "their-lang", hold: 3200, say: "Their phone starts in their language. A helper picks it." }, { tap: "their-save", hold: 4200, say: "Someone helps your loved one set up their phone: their name, and what to call them." }] },
  pair: {
    chapter: 0,
    say: "Their phone shows a code. You enter it to connect.",
    taps: [
      { tap: "pair-fill", hold: 2800, say: "Their phone shows a code. You enter it to connect." },
      { tap: "pair-connect", hold: 1400, say: "Their phone shows a code. You enter it to connect." },
    ],
  },
  upload: { chapter: 1, say: "You add the visit note.", taps: [{ tap: "use-note", hold: 2600, say: "You add the visit note. This one is made up." }] },
  missing: { chapter: 1, say: "Part of the page is missing. You choose what to do.", taps: [{ tap: "continue", hold: 4000, say: "Part of the page is missing. Bridge marks it and never fills it in." }] },
  progress: { chapter: 2, say: "Bridge reads the note, step by step.", taps: [{ tap: "progress-next", hold: 1500, say: "Bridge reads the note, step by step." }] },
  needsYou: { chapter: 2, say: "One word is hard to read, so the run stops for you.", taps: [{ tap: "progress-next", hold: 2600, say: "One word is hard to read, so the run stops for you." }] },
  word: {
    chapter: 2,
    say: "You pick the word. Bridge never guesses.",
    taps: [
      { tap: "pick-word", hold: 2400, say: "You pick the word. Bridge never guesses." },
      { tap: "confirm-word", hold: 1000, say: "You pick the word. Bridge never guesses." },
    ],
  },
  results: {
    chapter: 3,
    say: "The visit in plain English.",
    taps: [
      { tap: "cite", hold: 4200, say: "You get the visit in plain English. Every sentence has a source." },
      { tap: "line", hold: 3200, say: "The source opens the exact line in the note." },
      { tap: "tab-cards", hold: 2400, say: "The medicines become short cards." },
      { tap: "to-verify", hold: 3600, say: "Next, you review what your loved one will read." },
    ],
  },
  verify: {
    chapter: 4,
    say: "A second AI translates the card back, so you can check it.",
    taps: [
      { tap: "plainer", hold: 4600, say: "A second AI translates the card back. One term is tricky, so you pick plainer words." },
      { tap: "to-approve", hold: 2800, say: "Each line now matches the note." },
    ],
  },
  // A card with no tricky term (Spanish).
  verifyClear: { chapter: 4, say: "A second AI translates the card back, so you can check it.", taps: [{ tap: "to-approve", hold: 5000, say: "A second AI translates the card back. Each line matches the note." }] },
  approve: { chapter: 5, say: "Nothing is shared until a caregiver approves.", taps: [{ tap: "approve", hold: 4600, say: "A caregiver approves. A card with no time set stays held back." }] },
  undo: { chapter: 5, say: "There are 10 seconds to change your mind.", taps: [] },
  ba0: { chapter: 6, say: "Now it's on their phone, in their language.", taps: [{ tap: "ba-next", hold: 4200, say: "Now it's on their phone, in their language, by name." }] },
  ba1: {
    chapter: 6,
    say: "One medicine at a time, with a voice.",
    taps: [
      { tap: "ba-listen", hold: 3800, say: "One medicine at a time. They can listen to it." },
      { tap: "ba-next", hold: 1800, say: "One medicine at a time. They move on when they're ready." },
    ],
  },
  ba2: {
    chapter: 6,
    say: "Bridge checks its own explanation, with pictures.",
    taps: [
      { tap: "teach-medicine-right", hold: 3800, say: "Bridge checks its own explanation: three pictures, never yes or no." },
      { tap: "ba-next", hold: 1800, say: "Clear the first time. Their caregiver sees that too." },
    ],
  },
  baAmlo: { chapter: 6, say: "The second medicine, with the time a caregiver set.", taps: [{ tap: "ba-next", hold: 3800, say: "The second medicine, with the time a caregiver set." }] },
  ba3: { chapter: 6, say: "What to watch for, and when to call 911.", taps: [{ tap: "ba-next", hold: 4600, say: "What to watch for, and when to call 911." }] },
  ba4: {
    chapter: 6,
    say: "If a picture doesn't land, Bridge says it another way.",
    taps: [
      { tap: "teach-warning-other", hold: 5200, say: "A different pick: Bridge says it another way, and asks again. Nothing is marked wrong." },
      { tap: "teach-warning-right", hold: 3200, say: "Then it's clear." },
      { tap: "ba-next", hold: 1800, say: "Then it's clear." },
    ],
  },
  ba5: { chapter: 6, say: "That's the whole trip, from your photo to their screen.", taps: [] },
};

export const walkthrough = {
  label: "Walkthrough",
  watch: "Watch it end to end",
  resume: "Keep watching",
  pause: "Pause",
  next: "Next tap",
  back: "Previous step",
  speeds: [1, 1.5, 2],
  speed: (r: number) => `Speed ${r}x. Tap to change`,
  play: "Play",
  skipWait: "Skip the wait",
  again: "Start over",
  you: "You",
  lovedOne: "Your loved one",
  waiting: "Nothing here yet. Cards only arrive after a caregiver approves.",
  sending: "Almost there. The caregiver can still undo.",
  sharedTag: "Demo: nothing was really sent",
} as const;
