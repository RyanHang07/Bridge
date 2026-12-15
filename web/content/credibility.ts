// Credibility (docs/SCOPE-landing-rest.md). Two halves with different rules:
// - Supporters: FICTIONAL foundations, invented for this demo and labelled as such on the page.
//   Never a real organization's name or look.
// - Research: REAL studies and guidelines behind Bridge's design, from docs/research/word-limits.md.
//   Shown as plain-text source cards linking to the source; no real logos (they'd suggest an endorsement).

export const credibility = {
  supporters: {
    label: "Supported by",
    disclaimer: "Illustrative. Bridge is a portfolio demo, and these organizations are fictional.",
    // Invented names. The mark ids pick a simple drawn mark in components/landing/Credibility.tsx.
    orgs: [
      { name: "Kestrel Language Access Trust", short: "Kestrel", sub: "Language Access Trust", mark: "wing" },
      { name: "Tidewell Family Health Fund", short: "Tidewell", sub: "Family Health Fund", mark: "wave" },
      { name: "Ostara Foundation for Older Adults", short: "Ostara", sub: "Foundation", mark: "sun" },
      { name: "Ninefold Caregivers Network", short: "NINEFOLD", sub: "Caregivers Network", mark: "grid" },
      { name: "Willowmere Health Literacy Institute", short: "Willowmere", sub: "Health Literacy Institute", mark: "leaf" },
    ],
  },
  research: {
    eyebrow: "Built on research",
    title: "Every limit on her card comes from a study",
    newTab: "(opens in a new tab)", // screen reader hint on each source link
    items: [
      {
        stat: "40 to 80%",
        finding: "of medical information is forgotten right away, and the more patients hear, the less they recall.",
        applies: "So Bridge gives her a card to look at, not a talk to remember.",
        source: "Kessels, 2003",
        href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC539473",
      },
      {
        stat: "2 to 3",
        finding: "items is what adults aged 64 to 80 hold at once, compared with 3 to 4 for younger adults.",
        applies: "So each card holds at most 3 labelled lines.",
        source: "Greene, Naveh-Benjamin and Cowan, 2020",
        href: "https://memory.psych.missouri.edu/assets/doc/articles/2020/Greene-et-al-2020-Psych-Aging.pdf",
      },
      {
        stat: "89% vs 53%",
        finding: "understood “2 pills in the morning and 2 in the evening”, compared with “every 12 hours”.",
        applies: "So Bridge uses named times, never “BID”.",
        source: "Davis, Wolf and others, 2008",
        href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2607498",
      },
      {
        stat: "8 to 10",
        finding: "words per sentence, and 3 or 4 main ideas per section, for health writing.",
        applies: "So her lines stay short and plain.",
        source: "CDC, Simply Put",
        href: "https://cdc.gov/health-literacy/pdf/Simply_Put.pdf",
      },
      {
        stat: "3",
        finding: "key points per visit is the consensus advice for talking with patients.",
        applies: "So the family summary leads with what changed.",
        source: "American Family Physician, 2015",
        href: "https://www.aafp.org/afp/2015/0715/p118.html",
      },
      {
        stat: "50%",
        finding: "of software-translated Spanish labels in Bronx pharmacies had errors.",
        applies: "So a second model translates every card back to English, and weak lines go to an interpreter.",
        source: "Sharif and others",
        href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3118429",
      },
    ],
  },
} as const;
