// 911 keyword check (SUCCESS.md #21). Plain code, no model call: it runs on the transcript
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
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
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

/** True when the banner should show from the keyword check alone. */
export function shouldShow911Banner(lines: string[]): boolean {
  return find911Keywords(lines).length > 0;
}
