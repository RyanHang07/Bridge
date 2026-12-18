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

/**
 * How it works: six steps, each a window on the left text and a screen on the phone
 * (design/motion-picks.md, "moving window" v3). The phone's own words come from the app
 * (content/app.ts and content/demo/case1.ts), so only the left column is written here.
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
      label: "04 · Check",
      name: "Check", // shown in the chapter title's place while this step is on
      title: "Read it back in English.",
      body: "A second AI translates each card back, so you can catch a tricky word before it's shared.",
    },
    {
      label: "05 · Approve",
      name: "Approve", // shown in the chapter title's place while this step is on
      title: "A caregiver says yes, with 10 seconds to undo.",
      body: "Nothing reaches your loved one without that yes.",
    },
    {
      label: "06 · Listen",
      name: "Listen", // shown in the chapter title's place while this step is on
      title: "In their language, at their pace.",
      body: "Your loved one gets one medicine per card, read aloud in Vietnamese or Spanish.",
    },
  ],
} as const;
