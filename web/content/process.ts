// How Bridge was made: the source for the case study card (Dec 14: no separate Process section;
// the How it works windows are the product's process). Every number here comes from the
// project's own records, so nothing is rounded up or invented:
// - docs/SUCCESS.md (checks, mistake log, model pick rule)
// - docs/bakeoff/README.md and evals/results/run-2-final-report.md (bake-off)
// - docs/bakeoff/blind-10-results.md (blind scoring)
// - docs/research/word-limits.md (research findings)
// - case-study/archive/voice-check/scores.md (voices)
// - docs/claude-docs/plan-doc.md (model picks, Dec 9)
// The intro carries "the gap" (Ryan's call: no separate section for it). Ryan writes the final words.

export const process = {
  eyebrow: "Process",
  title: "How Bridge was made",
  intro: [
    "A visit note is written in English shorthand. In many families, the person whose medicines changed doesn't read English, and the people who do weren't always in the room.",
    "Bridge is a portfolio project by Ryan Hang, built to learn AI product engineering and design. Every note here is synthetic. This is how it was researched, tested and built.",
  ],
  steps: [
    {
      label: "Research",
      date: "Dec 2",
      title: "Start with what people can actually take in",
      body: "Three synthetic visit notes, a line-by-line answer key for the first, and the research behind every limit on her card: older adults hold about 2 to 3 items at once, so each card holds at most 3 lines.",
      evidence: {
        kind: "compare",
        caption: "People who understood the dose instruction",
        rows: [
          { label: "“2 pills in the morning and 2 in the evening”", value: 89 },
          { label: "“every 12 hours”", value: 53 },
        ],
        note: "Davis and Wolf, 2008. So Bridge uses named times, never “BID”.",
      },
    },
    {
      label: "Success, written first",
      date: "Before Dec 8",
      title: "Decide what passing means before any model runs",
      body: "Safety lines are hard checks that must pass every time: numbers survive, every claim cites its line, red flags always raise 911, nothing is guessed or diagnosed. Softer qualities, like tone, get target rates instead.",
      evidence: {
        kind: "stats",
        stats: [
          { value: "19", label: "hard checks, each must pass 100%" },
          { value: "5", label: "judgment calls, targets of 85 to 95%" },
        ],
      },
    },
    {
      label: "Bake-off",
      date: "Dec 8 to 9",
      title: "Claude and Gemini, tested on the same notes",
      body: "Claude Sonnet 5.5 against Gemini 3.8 Flash, in Vietnamese and Spanish. Safety tests ran three times and passed only if all three did. The first prompt missed a lot; the rules learned from those misses fixed most of it.",
      evidence: {
        kind: "bars",
        groups: [
          {
            caption: "First prompt, hard checks",
            rows: [
              { label: "Claude", value: 37, of: 40 },
              { label: "Gemini", value: 24, of: 40 },
            ],
          },
          {
            caption: "Final prompt, hard checks",
            rows: [
              { label: "Claude", value: 50, of: 50 },
              { label: "Gemini", value: 49, of: 50 },
            ],
          },
          {
            caption: "Safety tests, all 3 repeats pass",
            rows: [
              { label: "Claude", value: 28, of: 28 },
              { label: "Gemini", value: 27, of: 28 },
            ],
          },
        ],
        note: "Picked per language: Gemini for Vietnamese, Claude for Spanish.",
      },
    },
    {
      label: "Blind scoring",
      date: "Dec 9",
      title: "Score without knowing which model wrote it",
      body: "Ten outputs, model names hidden, scored by hand and then compared with Claude's own scoring. It also caught a real bug: a note for a different patient still produced a card.",
      evidence: {
        kind: "stats",
        stats: [
          { value: "88%", label: "agreement, 44 of 50 scores" },
          { value: "1", label: "safety bug found, now its own hard check" },
        ],
      },
    },
    {
      label: "Mistake log",
      date: "Ongoing",
      title: "Every miss becomes a test",
      body: "Each failure is written down with what went wrong, and becomes a new test case. One early miss: a medicine the note only listed was shown to her as current. Now unlisted medicines stay off her cards until the family confirms.",
      evidence: {
        kind: "stats",
        stats: [
          { value: "29", label: "mistakes logged so far" },
          { value: "12 / 17", label: "from Claude / from Gemini" },
        ],
      },
    },
    {
      label: "Voice",
      date: "Dec 8",
      title: "Pick voices by ear, on a phone",
      body: "Three voices per language, heard on a phone at normal volume with room noise. A Southern Vietnamese voice and a Latin American Spanish voice were picked. Numbers are spelled out as words before audio in every language, a rule the voice check confirmed.",
      evidence: {
        kind: "stats",
        stats: [
          { value: "9", label: "voices heard in 3 languages" },
          { value: "≤ 20 s", label: "for each card's audio" },
        ],
      },
    },
    {
      label: "Design and build",
      date: "Dec 10 to 14",
      title: "A calm brand, then this page",
      body: "A logo of four pieces that meet in a heart, Sora and Hanken Grotesk type (full Vietnamese support), a style lab of motion tests, and a review of 24 health and AI brand sites before building this page.",
      evidence: {
        kind: "stats",
        stats: [
          { value: "24", label: "brand sites reviewed" },
          { value: "0", label: "real patients: synthetic notes only" },
        ],
      },
    },
  ],
  limits: {
    title: "Not done yet",
    items: [
      "A native speaker review of the Vietnamese and Spanish.",
      "A clinician's review of the clinical details.",
      "Reading a real photo of the note, end to end.",
      "Bring your own key, so anyone can try it with their own API keys.",
    ],
  },
} as const;
