// Finds "with meals" in a dose, in the app's three languages, so the screen can make it stand out.
// It only marks words that are already there. A sentence that says not to ("do not take with food")
// is left alone: bold and a plate would point the wrong way.

const EN = "(?:with|before|after) (?:(?:a|each|every|your) )?(?:meals?|food|breakfast|lunch|dinner)(?: and (?:with )?(?:breakfast|lunch|dinner))*";
const VI = "(?:cùng|trong|trước|sau|với) (?:(?:các|mỗi) )?(?:bữa (?:ăn|sáng|trưa|tối)|thức ăn)(?: và (?:(?:cùng|trong|trước|sau|với) )?bữa (?:sáng|trưa|tối))*";
const ES = "(?:con|antes de|antes del|después de|después del) (?:(?:el|la|las|los|cada) )?(?:desayuno|almuerzo|cena|comidas?|alimentos)(?: y (?:con )?(?:(?:el|la) )?(?:desayuno|almuerzo|cena))*";
const MEAL = new RegExp(`(?<!\\p{L})(?:${EN}|${VI}|${ES})(?!\\p{L})`, "giu");
const NOT = /(?<!\p{L})(?:not|never|avoid|don['’]t|không|đừng|tránh|no|nunca|evite)(?!\p{L})/iu;
const DOSE = /\d\s*(?:mg|mcg|ml|g|units?|viên)(?!\p{L})|(?<!\p{L})(?:tablets?|pills?|capsules?)(?!\p{L})/iu;

export type MealBit = { text: string; meal: boolean };

export function splitMeal(raw: string): MealBit[] {
  const text = raw.normalize("NFC");
  const bits: MealBit[] = [];
  let at = 0;
  for (const m of text.matchAll(MEAL)) {
    const sentence = text.slice(0, m.index).split(/[.;!?]\s/).at(-1)!;
    if (NOT.test(sentence)) continue;
    if (m.index > at) bits.push({ text: text.slice(at, m.index), meal: false });
    bits.push({ text: m[0], meal: true });
    at = m.index + m[0].length;
  }
  if (at < text.length) bits.push({ text: text.slice(at), meal: false });
  return bits;
}

/** A summary sentence about a dose. Other mentions of meals in a summary stay plain. */
export const saysDose = (s: string) => DOSE.test(s);
