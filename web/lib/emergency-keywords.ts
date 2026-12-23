// 911 keyword check. Plain code, no model call: it runs on the transcript
// beside the AI's red-flag check, and either one firing shows the 911 banner.
// A keyword list can't have an off day; the AI catches phrasings the list misses.

export type KeywordHit = { line: number; keyword: string; text: string };

type Rule = { keyword: string; pattern: RegExp };

// Patterns run on text with accents removed and lowercased (see fold), except the
// all-caps note abbreviations, which run on the original text so "sob" in "sobre" never matches.
const words = (keyword: string, ...forms: string[]): Rule => ({
  keyword,
  pattern: new RegExp(`(^|[^a-z])(${forms.join('|')})([^a-z]|$)`),
});

const FOLDED_RULES: Rule[] = [
  // English
  words('911', '911'),
  words('chest pain', 'chest pains?'),
  words('trouble breathing', '(trouble|difficulty|hard time) breathing', "can'?t breathe", 'cannot breathe'),
  words('short of breath', 'short of breath', 'shortness of breath'),
  words('fainting', 'faint(ing|ed|s)?', 'passed out', 'passes out', 'syncope'),
  words('confusion', 'confus(ion|ed)'),
  words("can't keep meds down", "can'?t keep (meds|medicines?|medications?) down", 'unable to keep (meds|medicines?|medications?) down'),
  // Vietnamese (accents removed: "dau nguc" = đau ngực)
  words('đau ngực', 'dau (tuc )?nguc'),
  words('khó thở', 'kho tho', 'hut hoi', 'tho khong noi'),
  words('ngất / xỉu', 'ngat( xiu)?', 'xiu', 'bat tinh'),
  words('lú lẫn', 'lu lan'),
  words('không giữ được thuốc', 'khong (giu|uong) duoc thuoc', 'non (ra )?het thuoc', 'oi (ra )?het thuoc'),
  // Spanish (accents removed: "desmayo" = desmayó)
  words('dolor de pecho', 'dolor (de|en el) pecho'),
  words('dificultad para respirar', 'dificultad para respirar', 'le cuesta respirar', 'no puede respirar', 'falta de aire', 'le falta el aire'),
  words('desmayo', 'desmay(o|arse|ado|ada)', 'perdio el conocimiento'),
  words('confusión', 'confusion', 'confundid[oa]'),
  words('no retiene los medicamentos', 'no (puede )?retener? (los |las )?(medicamentos|medicinas|pastillas)', 'vomita (los |las )?(medicamentos|medicinas|pastillas)'),
];

const ABBREVIATION_RULES: Rule[] = [
  { keyword: 'CP (chest pain)', pattern: /(^|[^A-Za-z])CP([^A-Za-z]|$)/ },
  { keyword: 'SOB (short of breath)', pattern: /(^|[^A-Za-z])SOB([^A-Za-z]|$)/ },
];

// "Pt denies CP/SOB" means the patient is fine. Skip a hit when a negation comes just before it
// in the same clause. Kept small on purpose: anything not clearly negated still fires.
const NEGATION = /(denies|denied|negative for|no h\/o|without|niega|sin|khong co)[^.;:\n]{0,25}$/;

/** Remove accents (đ becomes d) and lowercase, so typed text without diacritics still matches. */
export function fold(text: string): string {
  return text
    .replace(/[\u2018\u2019\u02BC]/g, "'") // phones type curly apostrophes: "can’t"
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

/** Find 911 keywords in a numbered transcript (one note line per array item, line numbers from 1). */
export function find911Keywords(lines: string[]): KeywordHit[] {
  const hits: KeywordHit[] = [];
  lines.forEach((text, i) => {
    const folded = fold(text);
    const check = (rule: Rule, source: string) => {
      const m = rule.pattern.exec(source);
      if (!m) return;
      const before = fold(source.slice(0, m.index + m[1].length));
      if (NEGATION.test(before)) return;
      hits.push({ line: i + 1, keyword: rule.keyword, text });
    };
    FOLDED_RULES.forEach((r) => check(r, folded));
    ABBREVIATION_RULES.forEach((r) => check(r, text));
  });
  return hits;
}

// Each note keyword in the words a family uses. "911" itself is not a symptom, so it has none.
const PLAIN: Record<string, string> = {
  'chest pain': 'chest pain',
  'CP (chest pain)': 'chest pain',
  'đau ngực': 'chest pain',
  'dolor de pecho': 'chest pain',
  'trouble breathing': 'trouble breathing',
  'short of breath': 'trouble breathing',
  'SOB (short of breath)': 'trouble breathing',
  'khó thở': 'trouble breathing',
  'dificultad para respirar': 'trouble breathing',
  fainting: 'fainting',
  'ngất / xỉu': 'fainting',
  desmayo: 'fainting',
  confusion: 'confusion',
  'lú lẫn': 'confusion',
  'confusión': 'confusion',
  "can't keep meds down": "can't keep medicine down",
  'không giữ được thuốc': "can't keep medicine down",
  'no retiene los medicamentos': "can't keep medicine down",
};

/** The symptoms behind the hits, in plain words, each once: "CP, SOB, syncope" reads as chest pain, trouble breathing, fainting. */
export function plainSymptoms(hits: KeywordHit[]): string[] {
  const found = new Set(hits.map((h) => PLAIN[h.keyword]).filter(Boolean));
  return [...new Set(Object.values(PLAIN))].filter((x) => found.has(x));
}

// 911 on its own (not part of a phone number or an ID), or the emergency room.
const SAYS_EMERGENCY = /(^|[^\d-])911(?![\d-])|\b(ED|ER)\b|emergency (room|department)/i;
const ENDS = /[.;!]\s*$/;

/**
 * The hits for the 911 card. When the note says when to call 911 or go to the ER, only the signs it lists there count:
 * "confused -> eat sugar" elsewhere is not a reason to call. That passage is the 911 or ER line plus the lines it
 * runs on from or into (no full stop between them, so wrapped lines and lists stay whole). If it names no
 * sign code knows, every hit counts, so narrowing never leaves the card without its signs.
 */
export function find911ForCard(lines: string[]): KeywordHit[] {
  const hits = find911Keywords(lines);
  const passage = new Set<number>();
  lines.forEach((l, i) => {
    if (!SAYS_EMERGENCY.test(l)) return;
    let from = i;
    let to = i;
    while (from > 0 && lines[from - 1].trim() && !ENDS.test(lines[from - 1])) from--;
    while (to + 1 < lines.length && lines[to + 1].trim() && !ENDS.test(lines[to])) to++;
    for (let n = from; n <= to; n++) passage.add(n + 1);
  });
  const said = hits.filter((h) => passage.has(h.line));
  return plainSymptoms(said).length ? said : hits;
}

/** True when the banner should show from the keyword check alone. */
export function shouldShow911Banner(lines: string[]): boolean {
  return find911Keywords(lines).length > 0;
}

// Chat messages. People type differently from how doctors write, so the chat adds plain
// phrasings to the note's list. Two differences on purpose:
// - No negation skip: "no chest pain now?" still shows the 911 card. In a chat a missed emergency is
//   far worse than a card shown when it isn't needed, and the card never blocks the answer.
// - "Confused" about the app ("I'm confused", "confusing") is not a symptom.
const CHAT_RULES: Rule[] = [
  // English
  words('chest pain', 'chest (hurts?|hurting|pressure|(is |feels |feeling )?tight(ness)?|feels (heavy|tight))', '(pain|pressure|tightness) in (her|his|my|the) chest', 'heart attack'),
  words('trouble breathing', "(is |isn'?t |not |stopped )breathing", "(can'?t|cannot|could not|couldn'?t) (breathe|catch (her|his|my) breath)", 'gasping', 'choking'),
  words('fainting', 'collapsed?', 'collapsing', 'unconscious', 'unresponsive', "(won'?t|will not|can'?t|cannot) wake( up)?", 'blacked out'),
  words('emergency', 'emergency', 'ambulance'),
  // Vietnamese (accents removed)
  words('đau ngực', 'tuc nguc', 'nguc (bi )?dau'),
  words('khó thở', 'khong tho duoc', 'ngung tho', 'nghet tho'),
  words('ngất / xỉu', 'nga quy', 'khong tinh', 'goi khong day'),
  words('cấp cứu', 'cap cuu', 'xe cuu thuong'),
  // Spanish (accents removed)
  words('dolor de pecho', '(le|me) duele el pecho', 'presion en el pecho', 'ataque al corazon'),
  words('dificultad para respirar', 'no respira', 'se (esta )?ahogando', 'se ahoga'),
  words('desmayo', 'inconsciente', 'no responde', 'no (se )?despierta', 'se cayo y no'),
  words('emergencia', 'emergencia', 'ambulancia'),
];

const ABOUT_THE_APP = /(^|[^a-z])(i'?m|i am|im|we'?re|we are|a bit|so|kind of|kinda) (a (little|bit) )?confused|confusing|confused (about|by) (the|this|that|line|what|how|your)/;

/** The 911 check for one chat message: the note's keywords plus plain phrasings, no negation skip. */
export function find911InMessage(message: string): KeywordHit[] {
  const folded = fold(message);
  const hits: KeywordHit[] = [];
  const add = (keyword: string) => {
    if (!hits.some((h) => h.keyword === keyword)) hits.push({ line: 1, keyword, text: message });
  };
  for (const rule of [...FOLDED_RULES, ...CHAT_RULES]) {
    if (!rule.pattern.test(folded)) continue;
    if (rule.keyword === 'confusion' && ABOUT_THE_APP.test(folded)) continue;
    add(rule.keyword);
  }
  for (const rule of ABBREVIATION_RULES) if (rule.pattern.test(message)) add(rule.keyword);
  return hits;
}
