// Onboarding: whoever is helping sets up the loved one's phone (their name, and what to call
// them), the phone shows a pairing code, and you enter it on your side. Demo: nothing is sent anywhere;
// the names stay in this browser tab. Edit words here.

import type { Lang } from "./demo/case1";

export type Pronoun = "she" | "he" | "they";
export type Person = { name: string; pronoun: Pronoun; yourName: string };

/** Case 1's persona, so the demo opens ready. Every field can be changed or skipped. */
export const demoPerson: Person = { name: "Lan", pronoun: "she", yourName: "Kevin" };

/** The pairing code their phone shows in the demo. */
export const demoCode = "482615";
export const showCode = (c: string) => `${c.slice(0, 3)} ${c.slice(3)}`;

/** English forms for your side ("Is she", "Are they"). */
export function en(p: Pronoun) {
  return {
    she: { subj: "she", obj: "her", poss: "her", is: "is", has: "has" },
    he: { subj: "he", obj: "him", poss: "his", is: "is", has: "has" },
    they: { subj: "they", obj: "them", poss: "their", is: "are", has: "have" },
  }[p];
}
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** How their screen addresses them: the respectful title for she or he, the name alone for they. */
const title: Record<Lang, Record<Pronoun, string>> = {
  vi: { she: "Bà", he: "Ông", they: "" },
  es: { she: "Doña", he: "Don", they: "" },
};
export function greeting(lang: Lang, { name, pronoun }: Pick<Person, "name" | "pronoun">) {
  const n = [title[lang][pronoun], name.trim() || (lang === "vi" ? "bạn" : "amigo")].filter(Boolean).join(" ");
  return lang === "vi" ? `${n} ơi,` : `${n},`;
}
/** Vietnamese "your bottle" uses the same word as the title (bà, ông), or the name. */
export function illustration(lang: Lang, { name, pronoun }: Pick<Person, "name" | "pronoun">) {
  if (lang === "es") return "La imagen es un ejemplo. Revise su frasco.";
  const you = pronoun === "they" ? name.trim() || "mình" : title.vi[pronoun].toLowerCase();
  return `Hình chỉ là ví dụ. Xem chai thuốc của ${you}.`;
}

/** Their phone's very first screen: pick a language. Each option says its name in its own language;
 * no flags: flags stand for countries, not languages. */
export const pickLanguage = {
  title: "Chọn ngôn ngữ · Elija su idioma",
  en: "Choose a language",
  options: [
    { value: "vi", label: "Tiếng Việt", en: "Vietnamese" },
    { value: "es", label: "Español", en: "Spanish" },
  ] as const,
};

/** Their phone, for whoever is helping. Their language first, English under it. */
export const theirSetup: Record<
  Lang,
  { helper: string; title: string; name: string; call: string; options: Record<Pronoun, string>; hears: string; done: string; code: string; codeHint: string; codeHintEn: string }
> = {
  vi: {
    helper: "For whoever is helping set up this phone",
    title: "Cài đặt Bridge",
    name: "Tên",
    call: "Gọi là",
    options: { she: "Bà", he: "Ông", they: "Chỉ gọi tên" },
    hears: "Bridge sẽ chào:",
    done: "Xong",
    code: "Mã kết nối",
    codeHint: "Đưa mã này cho người chăm sóc.",
    codeHintEn: "Give this code to the caregiver. They enter it on their side.",
  },
  es: {
    helper: "For whoever is helping set up this phone",
    title: "Configurar Bridge",
    name: "Nombre",
    call: "Llamarle",
    options: { she: "Doña", he: "Don", they: "Solo el nombre" },
    hears: "Bridge saludará:",
    done: "Listo",
    code: "Código para conectar",
    codeHint: "Dé este código a quien le cuida.",
    codeHintEn: "Give this code to the caregiver. They enter it on their side.",
  },
};
/** English labels under the options, so a helper who doesn't read the language can still pick. */
export const pronounHint: Record<Pronoun, string> = { she: "she / her", he: "he / him", they: "they / them, name only" };
export const nameHint = "Their name, as they'd like to be called";

/** Your side. */
export const pair = {
  eyebrow: "Before the first note",
  title: "Connect to your loved one's phone",
  body: "Someone helps your loved one set up Bridge on their phone. Their phone then shows a 6-digit code.",
  code: "Code from their phone",
  wrong: "That code doesn't match. Check their phone.",
  fill: "Use the code on their phone",
  notYet: "Set up their phone first. It shows the code when it's done.",
  seeTheirs: "Show their phone",
  you: "Your name",
  connect: "Connect",
  skip: "Skip setup",
  skipHint: "The demo fills in a made-up family.",
  privacy: "Demo: names stay in this browser tab. Nothing is sent.",
  connected: (name: string) => `Connected to ${name.trim() || "your loved one"}'s phone`,
};
