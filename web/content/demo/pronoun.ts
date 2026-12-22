// The recorded case 1 text (English, for the family) calls the patient "she". The demo follows the
// pronoun picked in setup instead. Only the pronoun changes: every fact stays word for word.
//
// The recorded text only ever uses "her" as a possessive ("her routine"), so it maps to his/their;
// pronoun.test.mts fails if a new recorded sentence uses "her" any other way. With "they", the few
// verbs that follow "she" in the recording are changed to agree.

import type { Pronoun } from "../onboarding.ts";

const THEY_VERBS: Record<string, string> = { has: "have", is: "are", was: "were", does: "do" };

/** Words that follow a possessive "her" in the recording. */
export const HER_BEFORE = ["diabetes", "high", "routine", "daughter", "daily"];

export function withPronoun(text: string, p: Pronoun): string {
  if (p === "she") return text;
  const sub = p === "he" ? "he" : "they";
  const pos = p === "he" ? "his" : "their";
  const cap = (s: string, like: string) => (like[0] === like[0].toUpperCase() ? s[0].toUpperCase() + s.slice(1) : s);
  return text
    .replace(/\b(she|She)\b(\s+(\w+))?/g, (_m, w: string, gap?: string, verb?: string) => {
      const v = gap && verb ? (p === "they" && THEY_VERBS[verb] ? gap.replace(verb, THEY_VERBS[verb]) : gap) : "";
      return cap(sub, w) + v;
    })
    .replace(/\b(her|Her)\b/g, (w) => cap(pos, w));
}
