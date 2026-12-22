// The bake-off results shown on the case study card. Real numbers only.

export const bakeoff = [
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
] as const;

export const bakeoffNote = "Picked per language: Gemini for Vietnamese, Claude for Spanish.";
