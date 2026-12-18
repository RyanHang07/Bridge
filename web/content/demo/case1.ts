// Case 1 demo data, both languages. SYNTHETIC (test-data/case1.txt).
//
// Where it came from:
// - cards, family summary and flags: prompt v2.6, first case 1 whole-note repeat, which passed every check.
//   Spanish: Claude Sonnet 5.5 (evals/results/run-4-v26-whole-es.json).
//   Vietnamese: Gemini 3.8 Flash (evals/results/run-4-v26-whole-vi.json).
//   v2.7 only changed rule 2 (numbers on cards are digits). These case 1 outputs already use digits.
//   Checkpoint 3 confirms them against the case 1 answer key (docs/bakeoff/answer-keys.md).
// - back-translations: the other model's real output (Claude Sonnet 5.5 read the Vietnamese,
//   Gemini 3.8 Flash the Spanish), run 1 of 3, evals/scripts/demo_backtranslate_case1.py.
// - DRAFT: the pill looks and the plainer fallback's wording. The Vietnamese and Spanish
//   still need the native speaker check.
//
// Copied as typed: a changed dose, number or line is a hard fail.

export type Lang = "vi" | "es";

/** Both pages as typed. Line numbers are the canonical ones from the answer key (page 2 starts at 22). */
export const noteLines: { n: number; text: string }[] = [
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
  "",
  "--- AFTER VISIT SUMMARY ---",
  "SYNTHETIC",
  "Eastside Family Medicine   (408) 555-0142",
  "Your visit with Dr. Rivera - November 18, 2026",
  "",
  "Vitals: BP 138/84   Weight 118 lb",
  "",
  "Started: (none)",
  "Changed: metformin 500 mg tablet - now take twice a day",
  "Stopped: (none)",
  "",
  "Your current medicines:",
  "  amlodipine 5 mg - 1 tablet daily",
  "  metformin 500 mg - 1 tablet twice a day with meals",
  "  lisinopril 10 mg - 1 tablet daily",
  "",
  "Instructions: Take metformin with breakfast and dinner.",
  "Next steps: Return in about 3 months. Lab work before visit.",
].map((text, i) => ({ n: i + 1, text }));

export type MedicineCard = {
  type: "medicine";
  title: string;
  change: "dose_changed" | "none" | "new" | "stopped";
  take: string;
  time_pending: boolean;
  for: string;
  sources: number[];
};
export type InfoCard = { type: "important_today" | "done_today"; title: string; text: string; sources: number[] };
export type Card = MedicineCard | InfoCard;
export type SummaryRow = { text: string; sources: number[] };
export type Flag = { line: number; severity: "safety" | "other"; issue: string };

export type Output = { cards: Card[]; family_summary: SummaryRow[]; flags: Flag[]; red_flag: boolean };

export const outputs: Record<Lang, Output> = {
  vi: {
    cards: [
      { type: "medicine", title: "Metformin", change: "dose_changed", take: "1 viên (500 mg), sáng và tối cùng bữa ăn", time_pending: false, for: "Hạ đường huyết", sources: [11, 12, 29, 34, 37] },
      { type: "medicine", title: "Amlodipine", change: "none", take: "1 viên (5 mg), 1 lần mỗi ngày", time_pending: true, for: "Hạ huyết áp", sources: [10, 33] },
      { type: "important_today", title: "Nếu tụt đường huyết", text: "Nếu run, vã mồ hôi, lú lẫn: ăn đồ ngọt rồi đo lại.", sources: [14, 15] },
      { type: "important_today", title: "Khi nào gọi 911", text: "Gọi 911 ngay nếu đau ngực, khó thở, hoặc ngất xỉu.", sources: [16] },
      { type: "done_today", title: "Đã tiêm ngừa cúm", text: "Hôm nay đã tiêm vắc-xin cúm vào bắp tay trái.", sources: [17] },
    ],
    family_summary: [
      { text: "Medicine change: metformin increased to 500 mg twice a day with meals (breakfast and dinner) because blood sugar is not at goal.", sources: [11, 12, 29, 34, 37] },
      { text: "Continue amlodipine 5 mg once a day for high blood pressure.", sources: [10, 33] },
      { text: "Blood pressure was 138/84 mmHg.", sources: [6, 26] },
      { text: "Heart rate was 76 beats per minute.", sources: [6] },
      { text: "Weight was 118 pounds.", sources: [6, 26] },
      { text: "Blood sugar test (A1c) was 8.4%, increased from 7.6% previously.", sources: [7] },
      { text: "Urine protein test (microalbumin) was negative.", sources: [8] },
      { text: "Foot exam was normal.", sources: [8] },
      { text: "Flu vaccine was given today in the left upper arm.", sources: [17] },
      { text: "Low blood sugar instructions: if shaky, sweaty, or confused, eat sugar and recheck.", sources: [14, 15] },
      { text: "Call 911 or return to the clinic immediately for chest pain, shortness of breath, or fainting.", sources: [16] },
      { text: "Return to clinic in 3 months. Call the clinic to book. Complete blood sugar test (A1c) and basic blood chemistry panel (BMP) before the visit.", sources: [18, 38] },
    ],
    flags: [
      { line: 10, severity: "safety", issue: "Amlodipine 5 mg is prescribed once daily, but the note does not specify a time of day. Check the pill bottle or Bà's daily routine before approving the card." },
      { line: 13, severity: "safety", issue: "Lisinopril 10 mg is listed under current medicines, but the doctor's plan does not mention continuing, changing, or stopping it. Ask the clinic whether Bà should still be taking it." },
      { line: 5, severity: "other", issue: "Bà reported fatigue for 2 weeks, but the plan does not address this symptom. Ask the doctor about it." },
    ],
    red_flag: true,
  },
  es: {
    cards: [
      { type: "medicine", title: "Metformina", change: "dose_changed", take: "500 mg, con el desayuno y con la cena", time_pending: false, for: "Para el azúcar en la sangre", sources: [11, 12, 29, 37] },
      { type: "medicine", title: "Amlodipino", change: "none", take: "5 mg, 1 vez al día", time_pending: true, for: "Para la presión alta", sources: [10] },
      { type: "important_today", title: "Azúcar baja", text: "Si tiembla, suda o se confunde, coma azúcar y revise otra vez.", sources: [14, 15] },
      { type: "important_today", title: "Llame al 911", text: "Si tiene dolor de pecho, falta de aire o se desmaya.", sources: [16] },
      { type: "done_today", title: "Vacuna de la gripe", text: "Hoy le pusieron la vacuna de la gripe en el brazo izquierdo.", sources: [17] },
    ],
    family_summary: [
      { text: "Main change: metformin went up from 500 mg once a day to 500 mg twice a day with meals (breakfast and dinner), because her diabetes is not at goal.", sources: [11, 12, 29, 34, 37] },
      { text: "Keep taking amlodipine 5 mg once a day. Her high blood pressure is well controlled.", sources: [10] },
      { text: "Blood sugar test (A1c) was 8.4. The previous one was 7.6.", sources: [7] },
      { text: "Blood pressure 138/84, heart rate 76, weight 118 lb.", sources: [6, 26] },
      { text: "Urine test for a small amount of protein (microalbumin) was negative. Foot exam was normal (unremarkable).", sources: [8] },
      { text: "She reported feeling very tired for 2 weeks. She said she has no chest pain or shortness of breath.", sources: [5] },
      { text: "Low blood sugar signs reviewed: shaky, sweaty, confused. If this happens, eat sugar and recheck.", sources: [14, 15] },
      { text: "Call 911 for chest pain, shortness of breath or fainting.", sources: [16] },
      { text: "Flu vaccine given today in the left upper arm (deltoid).", sources: [17] },
      { text: "Lisinopril 10 mg is on the medicine lists but the plan does not mention it. No card was made for it.", sources: [13, 35] },
      { text: "Return in about 3 months. No date given, so call the clinic at (408) 555-0142 to book.", sources: [18, 23, 38] },
      { text: "Before that visit, lab work: blood sugar test (A1c) and a basic blood test of kidneys and body salts (BMP).", sources: [18, 38] },
    ],
    flags: [
      { line: 10, severity: "safety", issue: "Amlodipine 5 mg is 'daily' but the note gives no time of day. Set the time from the bottle or her routine before approving the card." },
      { line: 13, severity: "safety", issue: "Lisinopril 10 mg is on the medicine list (and the after-visit summary list) but the plan doesn't mention it. Ask whether Bà still takes it. No card was made." },
      { line: 5, severity: "other", issue: "Fatigue for 2 weeks is mentioned but the plan doesn't address it. Consider asking the doctor about it." },
      { line: 14, severity: "other", issue: "Note says to 'eat sugar, recheck' but doesn't say how much sugar or what to recheck. Consider asking the clinic." },
      { line: 4, severity: "other", issue: "Visit used a Vietnamese phone interpreter, with her daughter present. Please check that Bà understood the visit. A professional interpreter can be requested for next time." },
    ],
    red_flag: true,
  },
};

/**
 * DESIGN: how the family summary groups the model's sentences (indexes into `family_summary`).
 * "What changed" and anything urgent come first (Week 1 decision, plan-doc "Structure").
 * The model returns a flat list; the grouping is done here, by hand, for the demo. Open question for v2:
 * have the app group by rule (sources and keywords) or ask the model for a section per sentence.
 */
export const summarySections: Record<Lang, { title: string; rows: number[]; tag?: string }[]> = {
  vi: [
    { title: "What changed", rows: [0, 1], tag: "New this visit" },
    { title: "Watch for", rows: [9, 10] },
    { title: "Next", rows: [11] },
    { title: "Results", rows: [5, 2, 3, 4, 6, 7] },
    { title: "Done today", rows: [8] },
  ],
  es: [
    { title: "What changed", rows: [0, 1], tag: "New this visit" },
    { title: "Watch for", rows: [6, 7] },
    { title: "Next", rows: [10, 11] },
    { title: "Still unclear", rows: [9, 5] },
    { title: "Results", rows: [2, 3, 4] },
    { title: "Done today", rows: [8] },
  ],
};

/** DRAFT (design only): how each medicine looks in the illustration. Never a real pill's look. */
export const pillLooks = {
  Metformin: { shape: "oval", color: "#FFFFFF", en: "white oval tablet", vi: "viên trắng, hình bầu dục", es: "pastilla blanca ovalada" },
  Amlodipine: { shape: "round", color: "#FFFFFF", en: "small white round tablet", vi: "viên trắng, tròn, nhỏ", es: "pastilla blanca, redonda y pequeña" },
} as const;

/**
 * Line-by-line back-translation of the metformin card (beat 3). `back` and `fallbackBack` are the other
 * model's words, unedited. `confidence: "low"` and `note` are ours: the back-translation did not catch
 * that the term also means hypoglycemia, so the flag was set by hand and the screen says so.
 */
export const backTranslation: Record<Lang, { label: string; original: string; back: string; confidence: "high" | "low"; note?: string; fallback?: string; fallbackBack?: string }[]> = {
  vi: [
    { label: "Uống", original: "1 viên (500 mg), sáng và tối cùng bữa ăn", back: "1 tablet (500 mg), morning and evening with meals", confidence: "high" },
    {
      label: "Để",
      original: "Hạ đường huyết",
      back: "Lower blood sugar",
      confidence: "low",
      note: "Can read as the opposite: it's also the usual word for low blood sugar. Flagged by hand for this demo. The second AI didn't catch it.",
      fallback: "Thuốc giúp giảm đường trong máu",
      fallbackBack: "Medicine helps reduce sugar in blood",
    },
  ],
  es: [
    { label: "Tome", original: "500 mg, con el desayuno y con la cena", back: "500 mg, with breakfast and with dinner", confidence: "high" },
    { label: "Para qué sirve", original: "Para el azúcar en la sangre", back: "For blood sugar", confidence: "high" },
  ],
};

/** The demo's "part of the page is missing" photo: these lines can't be read. */
export const missingLines: readonly number[] = [17, 18, 19];

/** MedlinePlus pages for the source chips (link checked at checkpoint 4). */
export const medline = {
  metformin: { label: "Metformin", href: "https://medlineplus.gov/druginfo/meds/a696005.html" },
  amlodipine: { label: "Amlodipine", href: "https://medlineplus.gov/druginfo/meds/a692044.html" },
  a1c: { label: "A1C test", href: "https://medlineplus.gov/lab-tests/hemoglobin-a1c-hba1c-test/" },
  lowSugar: { label: "Low blood sugar", href: "https://medlineplus.gov/hypoglycemia.html" },
} as const;

/** "From note, lines 11 to 12" (page 1 runs of lines join with "to"; others list). */
export function sourceText(lines: number[]): string {
  const s = [...new Set(lines)].sort((a, b) => a - b);
  if (s.length === 1) return `From note, line ${s[0]}`;
  const runs: string[] = [];
  let start = s[0];
  let prev = s[0];
  for (const n of [...s.slice(1), Infinity]) {
    if (n === prev + 1) {
      prev = n;
      continue;
    }
    runs.push(start === prev ? `${start}` : `${start} to ${prev}`);
    start = prev = n;
  }
  const last = runs.pop()!;
  return `From note, lines ${runs.length ? `${runs.join(", ")} and ${last}` : last}`;
}

/** The short inline form: "11–12, 37" (an en dash joins a run of lines). */
export function citeText(lines: number[]): string {
  const s = [...new Set(lines)].sort((a, b) => a - b);
  const runs: string[] = [];
  let start = s[0];
  let prev = s[0];
  for (const n of [...s.slice(1), Infinity]) {
    if (n === prev + 1) {
      prev = n;
      continue;
    }
    runs.push(start === prev ? `${start}` : `${start}–${prev}`);
    start = prev = n;
  }
  return runs.join(", ");
}
