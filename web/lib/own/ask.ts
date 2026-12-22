// "Ask about this note" with your own key. One question at a time, no memory between questions:
// every answer comes from the note alone. The 911 check runs on the question in code, before any AI, and
// the AI's answer only shows after code checks it. A failed check shows a plain line instead, never the
// answer. Not evaluated: the chat says so.

import { z } from "zod";
import { find911InMessage } from "../emergency-keywords.ts";
import { NOT_READ, fenceSafe, fill, parse } from "./pipeline.ts";
import { askPrompt } from "./prompts.ts";
import { ask, type Provider } from "./providers.ts";
import type { Keys } from "./vault.ts";

export const MAX_QUESTION = 300;

const answerSchema = z.object({
  kind: z.enum(["answer", "unknown", "refusal"]),
  rows: z.array(z.object({ text: z.string().min(1), sources: z.array(z.number().int()) })).min(1).max(4),
  add: z.string().nullish(),
});
export type LiveAnswer = { kind: "answer" | "unknown" | "refusal"; rows: { text: string; sources: number[] }[]; add: string | null };
export type CheckFail = "lines" | "numbers" | "refusal" | "unread";

export function buildAskPrompt(lines: string[], question: string) {
  return fill(askPrompt, {
    note: fenceSafe(lines.map((l, i) => `${i + 1}. ${l}`).join("\n")),
    question: fenceSafe(question.replace(/\s+/g, " ").trim().slice(0, MAX_QUESTION)),
  });
}

const numbers = (s: string) => [...s.matchAll(/\d+(?:[.,/:-]\d+)*/g)].map((m) => m[0]);

/**
 * The checks done in code before an answer shows:
 * - every source is a real, non-empty line of the note, and every fact (an "answer" row) has one;
 * - every number in a row appears in that row's own cited lines, exactly as written;
 * - a refusal states nothing: one row, no number, no source;
 * - an answer never states a fact from a line that wasn't read;
 * - the suggested clinic question adds no number the note doesn't have.
 */
export function checkAnswer(a: LiveAnswer, lines: string[]): CheckFail | null {
  const real = (n: number) => n >= 1 && n <= lines.length && !!lines[n - 1].trim();
  for (const r of a.rows) {
    if (!r.sources.every(real)) return "lines";
    if (a.kind === "answer" && !r.sources.length) return "lines";
  }
  if (a.kind === "refusal" && (a.rows.length !== 1 || a.rows[0].sources.length || numbers(a.rows[0].text).length)) return "refusal";
  for (const r of a.rows) {
    const cited = r.sources.map((n) => lines[n - 1]).join("\n");
    if (numbers(r.text).some((n) => !cited.includes(n))) return "numbers";
    if (a.kind === "answer" && r.sources.some((n) => lines[n - 1].includes(NOT_READ)) && !/not read|wasn't read|missing/i.test(r.text)) return "unread";
  }
  const note = lines.join("\n");
  if (a.add && numbers(a.add).some((n) => !note.includes(n))) return "numbers";
  return null;
}

export type Asked =
  | { state: "checked"; answer: LiveAnswer }
  | { state: "failed"; why: CheckFail };

/** Ask the writer model about the note. Throws ProviderError for key, network and format problems. */
export async function askNote(keys: Keys, provider: Provider, lines: string[], question: string, signal: AbortSignal): Promise<Asked> {
  const got = parse(await ask(provider, keys[provider]!, buildAskPrompt(lines, question), [], signal), answerSchema, provider);
  const answer: LiveAnswer = { kind: got.kind, rows: got.rows, add: got.add?.trim() || null };
  const why = checkAnswer(answer, lines);
  return why ? { state: "failed", why } : { state: "checked", answer };
}

/** In code, on the question, before any AI: does it name a 911 symptom? */
export const urgentQuestion = (q: string) => find911InMessage(q).length > 0;
