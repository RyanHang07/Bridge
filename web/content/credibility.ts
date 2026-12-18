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
    title: "Every limit on their card comes from a study",
    newTab: "(opens in a new tab)", // screen reader hint on each source link
    allRefs: { label: "All references", href: "/references" },
    // Each card, built to skim: the rule Bridge follows (headline), the number with a small chart,
    // one sentence of evidence, the source. "ref" is the number on the references page.
    items: [
      {
        ref: 1,
        stat: "40 to 80%",
        rule: "A card to look at, not a talk to remember",
        finding: "of what the doctor says is forgotten right away.",
        source: "Kessels, 2003",
        href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC539473",
        chart: { kind: "range", max: 100, unit: "%", from: 40, to: 80, label: "Forgotten right away", ticks: [0, 50, 100] },
      },
      {
        ref: 2,
        stat: "2 to 3",
        rule: "At most 3 lines on a card",
        finding: "items is all adults aged 64 to 80 hold at once.",
        source: "Greene and others, 2020",
        href: "https://memory.psych.missouri.edu/assets/doc/articles/2020/Greene-et-al-2020-Psych-Aging.pdf",
        chart: {
          kind: "ranges",
          max: 5,
          unit: " items",
          rows: [
            { label: "Ages 64 to 80", from: 2, to: 3, main: true },
            { label: "Younger adults", from: 3, to: 4, main: false },
          ],
        },
      },
      {
        ref: 3,
        stat: "89% vs 53%",
        rule: "Morning and evening, never “BID”",
        finding: "understood named times, versus “every 12 hours”.",
        source: "Davis and others, 2009",
        href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2607498",
        chart: {
          kind: "bars",
          max: 100,
          unit: "%",
          rows: [
            { label: "“2 in the morning, 2 in the evening”", value: 89, main: true },
            { label: "“Every 12 hours”", value: 53, main: false },
          ],
        },
      },
      {
        ref: 4,
        stat: "8 to 10",
        rule: "Short, plain sentences",
        finding: "words per sentence is the target for health writing.",
        source: "CDC, Simply Put",
        href: "https://cdc.gov/health-literacy/pdf/Simply_Put.pdf",
        chart: { kind: "range", max: 20, unit: " words", from: 8, to: 10, label: "Words per sentence", ticks: [0, 10, 20] },
      },
      {
        ref: 5,
        stat: "3",
        rule: "Lead with what changed",
        finding: "key points per visit is the advice for clinicians.",
        source: "Hersh and others, 2015",
        href: "https://www.aafp.org/afp/2015/0715/p118.html",
        chart: { kind: "count", n: 3, label: "Key points per visit" },
      },
      {
        ref: 6,
        stat: "50%",
        rule: "A second AI checks every card",
        finding: "of computer-translated Spanish labels had errors.",
        source: "Sharif and Tse, 2010",
        href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3118429",
        chart: {
          kind: "split",
          parts: [
            { label: "Half English, half Spanish", value: 43, main: true },
            { label: "Spelling or grammar", value: 7, main: true, light: true },
            { label: "No error found", value: 50, main: false },
          ],
        },
      },
    ],
  },
} as const;

/** The references page (/references). Full citations for every study the landing page uses. */
export const references = {
  title: "References",
  intro: "The studies and guidelines behind Bridge's design. Numbers match the research cards on the home page.",
  back: { label: "Back to Bridge", href: "/#research-title" },
  items: [
    {
      n: 1,
      cite: "Kessels RPC. Patients' memory for medical information. Journal of the Royal Society of Medicine. 2003;96(5):219–222.",
      href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC539473",
      used: "Why Bridge gives your loved one a card to look at, with audio alongside the text, not audio alone.",
    },
    {
      n: 2,
      cite: "Greene NR, Naveh-Benjamin M, Cowan N. Adult age differences in working memory capacity: spared central storage but deficits in ability to maximize peripheral storage. Psychology and Aging. 2020;35(6):866–880.",
      href: "https://memory.psych.missouri.edu/assets/doc/articles/2020/Greene-et-al-2020-Psych-Aging.pdf",
      used: "The limit of 3 labelled lines per medicine card.",
    },
    {
      n: 3,
      cite: "Davis TC, and others. Improving patient understanding of prescription drug label instructions. Journal of General Internal Medicine. 2009.",
      href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2607498",
      used: "Named times of day (morning, evening) instead of “twice daily” or “every 12 hours”.",
    },
    {
      n: 4,
      cite: "Centers for Disease Control and Prevention. Simply Put: A guide for creating easy-to-understand materials. 3rd edition. 2009.",
      href: "https://cdc.gov/health-literacy/pdf/Simply_Put.pdf",
      used: "Sentence length and the number of ideas per section.",
    },
    {
      n: 5,
      cite: "Hersh L, Salzman B, Snyderman D. Health literacy in primary care practice. American Family Physician. 2015;92(2):118–124.",
      href: "https://www.aafp.org/afp/2015/0715/p118.html",
      used: "Leading the family summary with the few points that changed.",
    },
    {
      n: 6,
      cite: "Sharif I, Tse J. Accuracy of computer-generated, Spanish-language medicine labels. Pediatrics. 2010.",
      href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3118429",
      used: "Back-translation by a second model, and the interpreter handoff for weak lines.",
    },
  ],
} as const;
