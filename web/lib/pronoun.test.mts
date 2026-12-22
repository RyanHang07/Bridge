import { test } from "node:test";
import assert from "node:assert/strict";
import { HER_BEFORE, withPronoun } from "../content/demo/pronoun.ts";
import { outputs } from "../content/demo/case1.ts";

test("she stays as recorded; he and they change only the pronoun", () => {
  const s = "She said she has no chest pain. Her high blood pressure is fine, so her routine stays.";
  assert.equal(withPronoun(s, "she"), s);
  assert.equal(withPronoun(s, "he"), "He said he has no chest pain. His high blood pressure is fine, so his routine stays.");
  assert.equal(withPronoun(s, "they"), "They said they have no chest pain. Their high blood pressure is fine, so their routine stays.");
  assert.equal(withPronoun("Shell and shed", "they"), "Shell and shed");
});

test("every recorded 'her' is a possessive the swap knows", () => {
  for (const lang of ["vi", "es"] as const) {
    const out = outputs[lang];
    const texts = [...out.family_summary.map((r) => r.text), ...out.flags.map((f) => f.issue)];
    for (const t of texts)
      for (const m of t.matchAll(/\bher\s+(\w+)/gi)) assert.ok(HER_BEFORE.includes(m[1].toLowerCase()), `"her ${m[1]}" in: ${t}`);
    // And no "she" followed by a verb the "they" swap doesn't agree.
    for (const t of texts) for (const m of t.matchAll(/\bshe\s+(\w+)/gi)) assert.ok(["has", "said", "reported", "is", "was", "does"].includes(m[1].toLowerCase()), `"she ${m[1]}" in: ${t}`);
  }
});
