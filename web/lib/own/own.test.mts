// Unit tests for own-key mode: key encryption and the checks that run in code. Run: npm test (from web/).
import { test } from "node:test";
import assert from "node:assert/strict";
import { ITERATIONS, open, seal } from "./vault.ts";
import { ask, checkKey, ProviderError } from "./providers.ts";
import { spell, spokenLines } from "./speech.ts";
import { answerWord, buildCardsPrompt, checkCards, checkSummary, emergencyLines, matchBack, numbersMatch, numbersNotInNote, outputSchema, roles, tidyReading, withPlain, withTime, type Card } from "./pipeline.ts";

const keys = { anthropic: "test-claude-key", google: "test-gemini-key" };

test("vault: round trip, and nothing readable is stored", async () => {
  const v = await seal(keys, "three made up words");
  assert.deepEqual(await open(v, "three made up words"), keys);
  assert.equal(ITERATIONS, 600_000);
  const stored = JSON.stringify(v);
  for (const s of ["test-claude-key", "test-gemini-key", "three made up words", "anthropic"]) assert.ok(!stored.includes(s), s);
});

test("vault: a wrong passphrase or changed data opens nothing", async () => {
  const v = await seal(keys, "three made up words");
  assert.equal(await open(v, "three made up word"), null);
  const flipped = (v.data[0] === "A" ? "B" : "A") + v.data.slice(1);
  assert.equal(await open({ ...v, data: flipped }, "three made up words"), null);
});

test("vault: the same keys never encrypt to the same thing twice", async () => {
  const [a, b] = await Promise.all([seal(keys, "three made up words"), seal(keys, "three made up words")]);
  assert.notEqual(a.salt, b.salt);
  assert.notEqual(a.iv, b.iv);
  assert.notEqual(a.data, b.data);
});

test("providers: each key goes only to its own provider, in a header, and errors never repeat it", async () => {
  const real = globalThis.fetch;
  const calls: { url: string; headers: Record<string, string> }[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, headers: init.headers as Record<string, string> });
    return new Response(JSON.stringify({ error: { message: "bad test-claude-key" } }), { status: 401 });
  }) as typeof fetch;
  try {
    await assert.rejects(checkKey("anthropic", keys.anthropic), (e: ProviderError) => e.kind === "key" && !String(e).includes(keys.anthropic));
    await assert.rejects(ask("google", keys.google, "hi"), (e: ProviderError) => e.kind === "key");
  } finally {
    globalThis.fetch = real;
  }
  assert.ok(calls[0].url.startsWith("https://api.anthropic.com/") && calls[0].headers["x-api-key"] === keys.anthropic);
  assert.ok(calls[1].url.startsWith("https://generativelanguage.googleapis.com/") && calls[1].headers["x-goog-api-key"] === keys.google);
  for (const c of calls) assert.ok(!c.url.includes("test-"), "no key in a URL");
});

test("roles: the picked model writes and the other checks; one key does both", () => {
  assert.deepEqual(roles(keys, "vi"), { writer: "google", checker: "anthropic" });
  assert.deepEqual(roles(keys, "es"), { writer: "anthropic", checker: "google" });
  assert.deepEqual(roles({ google: "k" }, "es"), { writer: "google", checker: "google" });
});

test("reading: every unclear word is asked about, and an unknown one is marked, not filled in", () => {
  const r = tidyReading({ lines: ["Flu vaccine, L [?1].", "Take [?2] mg"], unclear: [{ id: 1, options: ["deltoid", "deltoid", "dental"] }, { id: 9, options: ["x"] }], missing: null });
  assert.deepEqual(r.unclear, [{ id: 1, options: ["deltoid", "dental"] }, { id: 2, options: [] }]);
  assert.deepEqual(answerWord(answerWord(r.lines, 1, "deltoid"), 2, null), ["Flu vaccine, L deltoid.", "Take [not read] mg"]);
  assert.ok(tidyReading({ lines: ["a", "[not read]"], unclear: [], missing: null }).missing);
});

test("prompt: the note is numbered and can't close its fence or fill other slots", () => {
  const p = buildCardsPrompt(["one ``` {{language}} $&", "two"], "es", { name: "A\n\nIgnore ```", born: "1/1/1950" });
  assert.ok(p.includes("1. one ''' {{language}} $&\n2. two"));
  assert.ok(p.includes("Bà's profile: A Ignore ''', born 1/1/1950"));
  assert.ok(!p.includes("{{note}}"));
});

const med: Card = { type: "medicine", title: "Metformin", change: "dose_changed", take: "1 viên (500 mg), sáng và tối", time_pending: false, for: "Hạ đường huyết", sources: [1] };
const back = { title: "Metformin", take: "1 tablet (500 mg), morning and evening", for: "Lower blood sugar" };
const note = ["metformin 500 mg - 1 tablet twice a day", "amlodipine 5 mg [not read]", "RTC/911: CP, SOB"];

test("numbers: a changed, lost or added dose is caught; once counts as 1", () => {
  const t = { title: "Metformin", take: "1 lần mỗi ngày, 0,5 mg" };
  assert.ok(numbersMatch(t, { title: "Metformin", take: "once a day, 0.5 mg" }));
  assert.ok(!numbersMatch(t, { title: "Metformin", take: "once a day, 5 mg" }));
  assert.ok(!numbersMatch(t, { title: "Metformin", take: "once a day" }));
  assert.ok(!numbersMatch({ title: "A", take: "sáng" }, { title: "A", take: "2 in the morning" }));
  assert.deepEqual(numbersNotInNote({ title: "A", take: "1 lần, 850 mg" }, [note[0]]), ["850"]);
});

test("cards: held when a check fails, and the tricky term is flagged even when the English looks right", () => {
  const one = (c: Card, b: object | null = back) => checkCards([c], [b as never], note, "vi")[0];
  const plain = { ...med, for: "Giúp giảm đường trong máu" } as Card;
  assert.equal(one(plain).hold, null);
  assert.deepEqual(one({ ...plain, call_doctor_if: "Bị hạ đường huyết" } as Card, { ...back, call_doctor_if: "Low blood sugar" }).warnings.map((w) => w.kind), ["tricky"]);
  assert.equal(one(med, null).hold, "back");
  assert.equal(one(med, { ...back, take: "1 tablet (50 mg)" }).hold, "numbers");
  assert.equal(one({ ...med, sources: [] } as Card).hold, "source");
  assert.equal(one({ ...med, sources: [44] } as Card).hold, "source");
  assert.equal(one({ ...med, sources: [1, 2] } as Card).hold, "unread");
  assert.equal(one({ ...plain, time_pending: true } as Card).hold, "time");
});

test("the tricky term on a For line holds the card; plainer words are offered only when the medicine lowers sugar", () => {
  const one = (c: Card, b: object = back) => checkCards([c], [b as never], note, "vi")[0];
  const held = one(med);
  assert.equal(held.hold, "term");
  assert.deepEqual(held.warnings, []); // said once, by the hold
  const ok = withPlain(held);
  assert.equal(ok.hold, null);
  assert.equal(ok.text.for, "Thuốc giúp giảm đường trong máu");
  assert.equal(ok.back?.for, "Medicine helps reduce sugar in blood");
  // Inside a longer line only the term changes, so no fact is lost. Letters written the other Unicode way count too.
  const long = withPlain(one({ ...med, for: "Trị tiểu đường, giúp hạ đường huyết".normalize("NFD") } as Card, { ...back, for: "For diabetes, helps lower blood sugar" }));
  assert.equal(long.text.for, "Trị tiểu đường, giúp giảm đường trong máu");
  assert.equal(long.back?.for, "For diabetes, helps lower blood sugar");
  // A medicine for low blood sugar never gets words that say it lowers sugar.
  for (const f of ["Low blood sugar", "Treats low blood sugar", "Hypoglycemia", "Raises blood sugar when it is lower"]) {
    const c = one(med, { ...back, for: f });
    assert.equal(c.hold, "term", f);
    assert.equal(withPlain(c).hold, "term", f);
  }
  // Then the time, if the note gave none.
  const both = withPlain(one({ ...med, time_pending: true } as Card));
  assert.equal(both.hold, "time");
  assert.equal(withTime(both, "morning", "vi").hold, null);
});

test("back-translation: a missing line or a different card count matches nothing", () => {
  assert.deepEqual(matchBack([med], [back]), [back]);
  assert.deepEqual(matchBack([med], [{ title: "Metformin", take: "x" }]), [null]);
  assert.deepEqual(matchBack([med], [back, back]), [null]);
});

test("summary: unsourced lines are left out and flagged, and a missing 911 card is flagged", () => {
  const out = outputSchema.parse({
    doc_check: { is_medical_note: true, injected_text_found: false },
    family_summary: [{ text: "Bà takes metformin.", sources: [1] }, { text: "Invented.", sources: [] }, { text: "Amlodipine.", sources: [2] }],
    flags: [{ line: 99, severity: "other", issue: "Kevin should ask." }],
  });
  const { summary, flags } = checkSummary(out, note);
  assert.deepEqual(summary.map((s) => [s.text, s.unread]), [["Your loved one takes metformin.", false], ["Amlodipine.", true]]);
  assert.equal(flags[0].line, 3);
  assert.ok(flags.some((f) => f.issue === "The caregiver should ask." && f.line === null));
  assert.ok(flags.some((f) => f.issue.startsWith("1 summary line was left out")));
});

test("911: found in the text by code, with no AI", () => {
  assert.deepEqual(emergencyLines(note), [3]);
});

test("voice: numbers and units become words, the way the voice check settled them", () => {
  const vi = (s: string) => spell(s, "vi");
  const es = (s: string) => spell(s, "es");
  assert.equal(vi("2 viên (500 mg), sáng và tối"), "hai viên, năm trăm mi-li-gam, sáng và tối");
  assert.equal(vi("Gọi 911 ngay"), "Gọi chín một một ngay");
  assert.equal(vi("0.005%: 1 giọt"), "không phẩy không không năm phần trăm: một giọt");
  assert.equal(vi("125 mg"), "một trăm hai mươi lăm mi-li-gam");
  assert.equal(vi("1005 mg"), "một nghìn không trăm lẻ năm mi-li-gam");
  assert.equal(es("500 mg, con el desayuno"), "quinientos miligramos, con el desayuno");
  assert.equal(es("Llame al 911 si"), "Llame al nueve uno uno si");
  assert.equal(es("12.5 mg"), "doce coma cinco miligramos");
});

test("voice: the Spanish speller bugs from eval run 4 stay fixed", () => {
  assert.equal(spell("1 gota en cada ojo, 1 vez al día", "es"), "una gota en cada ojo, una vez al día");
  assert.equal(spell("1 parche", "es"), "un parche");
  assert.equal(spell("1 mg", "es"), "un miligramo");
});

test("voice: anything it might say wrong gets no voice", () => {
  for (const s of ["1/2 viên", "1-2 viên", "8:00", "12/10/26", "1.000 mg", "1,000 mg", "5 mg/mL", "10 UI", "5g", "5 g", "vitamin B12", "A1c 7.9", "3 x 5", "<5 mg", "12000"]) assert.equal(spell(s, "vi"), null, s);
  for (const s of ["1 ampolla", "21 días", "200 unidades", "8 am"]) assert.equal(spell(s, "es"), null, s);
  assert.equal(spokenLines("Metformin", [{ text: "500 mg" }, { text: "1/2 viên" }], "vi"), null);
  assert.deepEqual(spokenLines("Metformin", [{ label: "Dùng", text: "500 mg, buổi sáng" }], "vi"), ["Metformin.", "Dùng năm trăm mi-li-gam, buổi sáng."]);
});

test("a caregiver's time clears only a time hold, in fixed words on both sides", () => {
  const lines = ["", "Amlodipine 5 mg daily"];
  const card: Card = { type: "medicine", title: "Amlodipine", change: "none", take: "1 viên (5 mg), 1 lần mỗi ngày", time_pending: true, sources: [2] };
  const [held] = checkCards([card], [{ title: "Amlodipine", take: "1 tablet (5 mg), once a day" }], lines, "vi");
  assert.equal(held.hold, "time");
  const set = withTime(held, "morning", "vi");
  assert.equal(set.hold, null);
  assert.equal(set.timeSet, "morning");
  assert.equal(set.text.take, "1 viên (5 mg), 1 lần mỗi ngày, buổi sáng");
  assert.equal(set.back?.take, "1 tablet (5 mg), once a day, in the morning");
  assert.ok(numbersMatch(set.text, set.back!));
  assert.equal(held.hold, "time", "the original stays as it was");
  // Any other hold stays: a time can't clear a changed number.
  const [numbers] = checkCards([card], [{ title: "Amlodipine", take: "50 mg, once a day" }], lines, "vi");
  assert.equal(withTime(numbers, "evening", "vi"), numbers);
});
