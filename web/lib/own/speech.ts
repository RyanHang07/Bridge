// The voice for an own-note card. Numbers and units are spelled out in words first (the Dec 8 voice check:
// a voice can't be trusted to read "500 mg"). A card with a pattern this file can't say for sure gets no
// voice at all, so a wrong dose is never spoken. The screen keeps its digits.

import type { Lang } from "./pipeline.ts";
import { post, ProviderError } from "./providers.ts";

/* ---------- Numbers to words ---------- */

const VI = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
function viInt(n: number): string {
  if (n < 10) return VI[n];
  if (n < 20) return "mười" + (n % 10 ? ` ${n % 10 === 5 ? "lăm" : VI[n % 10]}` : "");
  const u = n % 10;
  if (n < 100) return `${VI[Math.floor(n / 10)]} mươi` + (u ? ` ${u === 1 ? "mốt" : u === 5 ? "lăm" : VI[u]}` : "");
  if (n < 1000) return `${VI[Math.floor(n / 100)]} trăm` + (n % 100 ? (n % 100 < 10 ? ` lẻ ${VI[n % 100]}` : ` ${viInt(n % 100)}`) : "");
  const r = n % 1000;
  return `${viInt(Math.floor(n / 1000))} nghìn` + (r ? (r < 10 ? ` không trăm lẻ ${VI[r]}` : r < 100 ? ` không trăm ${viInt(r)}` : ` ${viInt(r)}`) : "");
}

const ES = "cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve".split(" ");
const ES_TENS = " - - treinta cuarenta cincuenta sesenta setenta ochenta noventa".split(" ");
const ES_HUNDREDS = " ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos".split(" ");
function esInt(n: number): string {
  if (n < 30) return ES[n];
  if (n < 100) return ES_TENS[Math.floor(n / 10)] + (n % 10 ? ` y ${ES[n % 10]}` : "");
  if (n === 100) return "cien";
  if (n < 1000) return ES_HUNDREDS[Math.floor(n / 100)] + (n % 100 ? ` ${esInt(n % 100)}` : "");
  const r = n % 1000;
  return (n < 2000 ? "mil" : `${esInt(Math.floor(n / 1000))} mil`) + (r ? ` ${esInt(r)}` : "");
}

const UNITS: Record<Lang, Record<string, [one: string, many: string]>> = {
  vi: { mg: ["mi-li-gam", "mi-li-gam"], mcg: ["mi-crô-gam", "mi-crô-gam"], ml: ["mi-li-lít", "mi-li-lít"], "%": ["phần trăm", "phần trăm"] },
  es: { mg: ["miligramo", "miligramos"], mcg: ["microgramo", "microgramos"], ml: ["mililitro", "mililitros"], "%": ["por ciento", "por ciento"] },
};
// "1 gota" is "una gota", "1 parche" is "un parche". A word on neither list isn't guessed.
const UNA = /^(?:gota|vez|tableta|pastilla|cápsula|cucharada|cucharadita|inyección|inhalación|aplicación|unidad|semana|hora|noche|mañana|tarde|dosis)(?![\p{L}])/iu;
const UN = /^(?:comprimido|parche|sobre|día|mes|año|minuto|vaso|frasco|óvulo|supositorio)(?![\p{L}])/iu;

/** The text with every number in words, or null when something in it can't be said for sure. */
export function spell(text: string, lang: Lang): string | null {
  const t = text
    .normalize("NFC")
    .replace(/(?<![\d.,])911(?![\d.,]*\d)/g, lang === "vi" ? "chín một một" : "nueve uno uno")
    .replace(/\s*[()]\s*/g, ", ")
    .replace(/,\s*(?=[,.;:]|$)/g, "");
  // Ranges, fractions, dates and clock times; thousands that could be decimals; numbers glued to letters.
  if (/\d\s*[/:\-–—x×]\s*\d|[/<>=+~≥≤°ºª#]|\d[.,]\d+[.,]\d/iu.test(t)) return null;
  if (/(?<![\d.,])[1-9]\d*[.,]\d{3}(?!\d)/.test(t)) return null;
  if (/\p{L}\d/u.test(t)) return null;
  let ok = true;
  const said = t.replace(/(\d+)(?:[.,](\d+))?(\s*(?:mcg|mg|ml|%)(?![\p{L}]))?(?:\s+(?=(\p{L}+)))?/giu, (all, whole: string, part: string | undefined, unit: string | undefined, next: string | undefined, at: number) => {
    const n = Number(whole);
    const after = t.slice(at + all.length);
    // Anything stuck to the number that isn't a known unit ("5g"), and letters that look like an unknown unit ("10 UI").
    if (n > 9999 || (!unit && /^\p{L}/u.test(after) && !/\s$/.test(all)) || (next && /^(?:g|kg|l|dl|ui|iu|u|meq|mmol|mmhg|cc|oz|lb|am|pm|h|hr|hrs)$/i.test(next))) {
      ok = false;
      return all;
    }
    const int = lang === "vi" ? viInt : esInt;
    const tail = /\s$/.test(all) ? " " : "";
    const unitWord = unit ? UNITS[lang][unit.trim().toLowerCase()] : null;
    if (part !== undefined) {
      const point = lang === "vi" ? "phẩy" : "coma";
      const digits = part.startsWith("0") ? [...part].map((d) => int(Number(d))).join(" ") : int(Number(part));
      return `${int(n)} ${point} ${digits}${unitWord ? ` ${unitWord[1]}` : ""}${tail}`;
    }
    let word = int(n);
    if (lang === "es" && (n % 10 === 1 && n % 100 !== 11)) {
      const una = !unitWord && UNA.test(after);
      const un = unitWord?.[0] !== "por ciento" && (!!unitWord || UN.test(after));
      if (n !== 1 && n % 100 !== 1) ok = false; // 21, 31...: rare on a card, and easy to say wrong
      else if (una) word = word.replace(/uno$/, "una");
      else if (un) word = word.replace(/uno$/, "un");
      else if (next) ok = false;
    }
    // Spanish hundreds change with the noun's gender ("doscientas unidades"); only units are sure.
    if (lang === "es" && n >= 200 && !unitWord && next) ok = false;
    return `${word}${unitWord ? ` ${n === 1 ? unitWord[0] : unitWord[1]}` : ""}${tail}`;
  });
  return ok && !/[\d%]/.test(said) ? said.trim() : null;
}

/** The whole card, one line per item, or null if any line can't be said for sure. */
export function spokenLines(title: string, rows: { label?: string; text: string }[], lang: Lang): string[] | null {
  const lines = [title, ...rows.map((r) => (r.label ? `${r.label} ${r.text}` : r.text))].map((l) => spell(l, lang));
  return lines.every((l): l is string => !!l) ? lines.map((l) => (/[.!?]$/.test(l) ? l : `${l}.`)) : null;
}

/* ---------- The voice ---------- */

// The picked voices and style (Dec 8 voice check), the same as the demo's recorded clips.
const VOICE: Record<Lang, string> = { vi: "vi-vn-assistant-4", es: "es-419-tutor-3" };
const STYLE: Record<Lang, string> = {
  vi: "Read this in a Southern Vietnamese (Saigon) accent, like a kind granddaughter talking to her grandmother. Slow, warm, clear, pause after each number. Pause for about one second between lines.",
  es: "Like a kind granddaughter talking to her grandmother. Slow, warm, clear, pause after each number. Pause for about one second between lines.",
};

/** One card's clip from Gemini, with your key. Returns base64 MP3. */
export async function speak(key: string, lines: string[], lang: Lang, signal: AbortSignal): Promise<string> {
  const r = (await post("google", key, "interactions", {
    model: "gemini-3.8-flash-tts",
    input: [{ type: "user_input", content: [{ type: "text", text: lines.join("\n"), annotations: [{ type: "speech_metadata", style: STYLE[lang] }] }] }],
    response_format: { type: "audio", mime_type: "audio/mp3" },
    generation_config: { speech_config: [{ voice: VOICE[lang] }] },
  }, signal)) as { steps?: { type?: string; content?: { type?: string; data?: string }[] }[] };
  const clips = (r.steps ?? []).filter((s) => s.type === "model_output").flatMap((s) => s.content ?? []).filter((c) => c.type === "audio" && c.data);
  const data = clips.at(-1)?.data;
  if (!data) throw new ProviderError("format", "google");
  return data;
}
