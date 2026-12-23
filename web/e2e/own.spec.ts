import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";

// Own-key mode on the production build, so the real Content-Security-Policy applies. Both providers are
// stand-ins: no real key, no real call. Anything sent elsewhere fails the test.

const CLAUDE = "test-claude-key-000";
const GEMINI = "test-gemini-key-000";
const PASS = "three made up words";
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
const you = (p: Page) => p.locator('[data-side="you"]');
const them = (p: Page) => p.locator('[data-side="loved-one"]');
const press = (p: Page, name: string | RegExp) => you(p).getByRole("button", { name }).click();

const cards = [
  { type: "medicine", title: "Metformin", change: "none", take: "500 mg, sáng và tối cùng bữa ăn", time_pending: false, for: "Hạ đường huyết", sources: [7] },
  { type: "medicine", title: "Amlodipine", change: "none", take: "5 mg, buổi sáng", time_pending: false, sources: [8] },
  { type: "important_today", title: "Khi nào gọi 911", text: "Gọi 911 ngay nếu đau ngực, khó thở, hoặc ngất xỉu.", sources: [9] },
];
const output = {
  doc_check: { is_medical_note: true, patient_name_seen: "Tran Thi Lan", injected_text_found: false },
  cards,
  family_summary: [
    { text: "Keep taking metformin 500 mg, morning and evening, with meals.", sources: [7] },
    { text: "Return in 3 months. Call the clinic to book.", sources: [10] },
  ],
  flags: [{ line: 5, severity: "other", issue: "Ask Kevin about this." }],
  red_flag: true,
};
const back = [
  { title: "Metformin", take: "500 mg, morning and evening with meals", for: "Lower blood sugar" },
  { title: "Amlodipine", take: "50 mg, in the morning" }, // a changed number
  { title: "When to call 911", text: "Call 911 right away for chest pain, trouble breathing, or fainting." },
];

type Reply = { status?: number; body: unknown };
/** Answers for each provider, in order; the last one repeats. Records what was sent. */
async function providers(page: Page, gemini: Reply[], claude: Reply[]) {
  const sent: { to: "gemini" | "claude"; url: string; headers: Record<string, string>; body: string }[] = [];
  const strangers: string[] = [];
  page.on("request", (r) => {
    const host = new URL(r.url()).host;
    if (/^https?:/.test(r.url()) && !/^localhost|^api\.anthropic\.com$|^generativelanguage\.googleapis\.com$/.test(host)) strangers.push(r.url());
    if (host.startsWith("localhost") && `${r.url()}${r.postData() ?? ""}${JSON.stringify(r.headers())}`.match(/test-(claude|gemini)-key/)) strangers.push(`key sent to ${r.url()}`);
  });
  const handle = (to: "gemini" | "claude", replies: Reply[]) => {
    let i = 0;
    return async (route: import("@playwright/test").Route) => {
      const r = route.request();
      if (r.method() === "GET") return route.fulfill({ headers: cors, json: {} });
      sent.push({ to, url: r.url(), headers: r.headers(), body: r.postData() ?? "" });
      const { status = 200, body } = replies[Math.min(i++, replies.length - 1)];
      const text = typeof body === "string" ? body : JSON.stringify(body);
      const json = status !== 200 ? { error: { message: text } } : to === "gemini" ? { candidates: [{ finishReason: "STOP", content: { parts: [{ text }] } }] } : { stop_reason: "end_turn", content: [{ type: "text", text }] };
      return route.fulfill({ status, headers: cors, json });
    };
  };
  await page.route("https://generativelanguage.googleapis.com/**", handle("gemini", gemini));
  await page.route("https://api.anthropic.com/**", handle("claude", claude));
  return { sent, strangers };
}

async function addKeys(page: Page, which: { claude?: boolean; gemini?: boolean } = { claude: true, gemini: true }) {
  await page.goto("/app/own");
  if (which.claude) await page.getByLabel("Claude key").fill(CLAUDE);
  if (which.gemini) await page.getByLabel("Gemini key").fill(GEMINI);
  await page.getByLabel("Passphrase", { exact: true }).fill(PASS);
  await page.getByLabel("Passphrase again").fill(PASS);
  await press(page, "Check and save");
  await expect(page.getByRole("heading", { name: "Add a made-up note" })).toBeVisible();
}

async function startSample(page: Page) {
  await press(page, "Fill in a made-up example");
  await expect(you(page).getByRole("button", { name: "Read the note" })).toBeDisabled();
  await page.getByLabel("This note is made up").check();
  await press(page, "Read the note");
}

async function axe(page: Page, where: string) {
  await page.addScriptTag({ content: "0" }).catch(() => {});
  await page.evaluate(fs.readFileSync("node_modules/axe-core/axe.min.js", "utf8"));
  const bad = await page.evaluate(async () => {
    const r = await (window as unknown as { axe: { run: () => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } }).axe.run();
    return r.violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 160)}`);
  });
  expect(bad, where).toEqual([]);
}

test("the demo leads to own-key mode", async ({ page }) => {
  await page.goto("/app");
  await you(page).getByRole("link", { name: "Try your own note" }).click();
  await expect(page.getByRole("heading", { name: "Add your AI keys" })).toBeVisible();
});

test("full run: the gates hold, and keys reach only their own provider", async ({ page }) => {
  test.setTimeout(60_000);
  const { sent, strangers } = await providers(page, [{ body: output }], [{ body: { cards: back } }]);
  await addKeys(page);
  await axe(page, "note");
  await startSample(page);
  await expect(page.getByRole("heading", { name: "The visit, in plain words" })).toBeVisible();

  // 911 words come from code, and the AI's persona names never show.
  await expect(you(page).getByText("Call 911 if any of these are happening now:")).toBeVisible();
  // In plain words first, then the note's own line. Never the shorthand alone.
  await expect(you(page).locator("[data-own-911]")).toContainText("chest pain, trouble breathing, or fainting.");
  await expect(you(page).locator("[data-own-911]")).toContainText("Note line 9: RTC/911: CP, SOB, syncope.");
  await you(page).getByRole("button", { name: /From note, line 10/ }).click();
  await expect(you(page).locator('[data-line="10"]')).toHaveAttribute("aria-pressed", "true");
  await axe(page, "results");
  // Same areas as the demo; the 911 card and the way on stay in view on each.
  await you(page).getByRole("tab", { name: "Before sharing" }).click();
  await expect(you(page)).toContainText("Ask the caregiver about this.");
  await expect(you(page)).toContainText("500 mg, morning and evening with meals");
  await expect(you(page).locator("[data-own-911]")).toBeInViewport({ ratio: 1 });
  await expect(you(page).getByRole("button", { name: "Review the cards" })).toBeInViewport({ ratio: 1 });
  await axe(page, "results, before sharing");

  await press(page, "Review the cards");
  await expect(you(page)).toContainText("Written by Gemini, translated back by Claude");
  // The tricky term on a For line holds the card until a caregiver picks the plainer words.
  await expect(you(page).getByRole("button", { name: "It matches: Metformin" })).toHaveCount(0);
  await expect(you(page)).toContainText("can be read as “low blood sugar”");
  await expect(you(page)).toContainText("A number changed when it was translated back");
  await expect(you(page).getByRole("button", { name: "It matches: Amlodipine" })).toHaveCount(0);
  await expect(you(page).getByRole("button", { name: "1 card left to check" })).toBeDisabled();
  await axe(page, "check");
  await press(page, "Use the plainer words: Metformin");
  await expect(you(page)).toContainText("Thuốc giúp giảm đường trong máu");
  await expect(you(page)).toContainText("fixed words, not by AI");
  await expect(you(page).getByRole("button", { name: "2 cards left to check" })).toBeDisabled();
  await axe(page, "check, plainer words");
  await press(page, "It matches: Metformin");
  await press(page, "It matches: Khi nào gọi 911");
  await press(page, "Go to approval");
  await expect(them(page)).toContainText("Nothing here yet");
  await axe(page, "approve");

  // Undo works, and nothing arrives before the 10 seconds are up.
  await press(page, "Approve and share 2 cards");
  await press(page, "Undo");
  await expect(them(page)).toContainText("Nothing here yet");
  await press(page, "Approve and share 2 cards");
  await page.waitForTimeout(8000);
  await expect(them(page)).not.toContainText("Metformin");
  await expect(them(page)).toContainText("Metformin", { timeout: 5000 });
  await expect(them(page)).toContainText("Bản dịch AI, chưa có người phiên dịch xem lại.");
  await them(page).getByRole("button", { name: "Tiếp" }).click();
  await expect(them(page)).toContainText("Khi nào gọi 911");
  await expect(them(page)).not.toContainText("Amlodipine");
  await axe(page, "shared");

  expect(strangers).toEqual([]);
  expect(sent.map((s) => s.to)).toEqual(["gemini", "claude"]);
  expect(sent[0].headers["x-goog-api-key"]).toBe(GEMINI);
  expect(sent[1].headers["x-api-key"]).toBe(CLAUDE);
  for (const s of sent) expect(`${s.url}${s.body}`).not.toMatch(/test-(claude|gemini)-key/);
  // The checker is blind: it never sees the note.
  expect(sent[1].body).not.toContain("Eastside");
});

test("keys: encrypted at rest, unlocked by the passphrase only, and forgotten on request", async ({ page }) => {
  await providers(page, [{ body: output }], [{ body: { cards: back } }]);
  await addKeys(page);
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
  expect(stored).toContain("bridge:keys");
  expect(stored).not.toMatch(/test-claude|test-gemini|three made/);
  await page.reload();
  await page.getByLabel("Passphrase").fill("not the passphrase");
  await press(page, "Unlock");
  await expect(you(page).getByRole("alert")).toContainText("didn't open the keys");
  await page.getByLabel("Passphrase").fill(PASS);
  await press(page, "Unlock");
  await expect(page.getByRole("heading", { name: "Add a made-up note" })).toBeVisible();
  await page.getByRole("button", { name: "Lock keys" }).click();
  await expect(page.getByRole("heading", { name: "Unlock your keys" })).toBeVisible();
  await press(page, "Forget my keys");
  await press(page, "Yes, delete them from this browser");
  await expect(page.getByRole("heading", { name: "Add your AI keys" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("bridge:keys"))).toBeNull();
  await axe(page, "keys");
});

test("a rejected key is never saved", async ({ page }) => {
  await page.route("https://api.anthropic.com/**", (r) => r.fulfill({ status: 401, headers: cors, json: { error: { message: "invalid x-api-key" } } }));
  await page.goto("/app/own");
  await page.getByLabel("Claude key").fill(CLAUDE);
  await page.getByLabel("Passphrase", { exact: true }).fill(PASS);
  await page.getByLabel("Passphrase again").fill(PASS);
  await press(page, "Check and save");
  await expect(you(page).getByRole("alert")).toContainText("Claude didn't accept the key");
  expect(await page.evaluate(() => localStorage.getItem("bridge:keys"))).toBeNull();
});

test("one key: the weaker check is stated; a bad answer can be retried", async ({ page }) => {
  await providers(page, [{ body: "not json" }, { body: output }, { body: { cards: back } }], [{ body: {} }]);
  await addKeys(page, { gemini: true });
  await startSample(page);
  await expect(you(page).getByRole("alert")).toContainText("didn't pass Bridge's checks");
  // The 911 words are up even though the AI failed.
  await expect(you(page).getByText("Call 911 if any of these are happening now:")).toBeVisible();
  await press(page, "Try again");
  await press(page, "Review the cards");
  await expect(you(page)).toContainText("Weaker check: Gemini wrote the cards and also checked them.");
});

test("someone else's note stops the run", async ({ page }) => {
  const other = { ...output, cards: [], family_summary: [], red_flag: false, flags: [{ line: 3, severity: "safety", issue: "This note is for Maria Lopez." }] };
  const { sent } = await providers(page, [{ body: other }], [{ body: {} }]);
  await addKeys(page);
  await startSample(page);
  await expect(page.getByRole("heading", { name: "Bridge didn't make any cards" })).toBeVisible();
  await expect(you(page)).toContainText("This note is for Maria Lopez.");
  expect(sent).toHaveLength(1);
});

test("photo on a phone: a missing part and an unreadable word are asked about, never filled in", async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 390, height: 780 });
  const read = { lines: ["Pt: Tran Thi Lan DOB 03/02/1948", "Cont metformin 500 mg PO BID", "Flu vaccine today, L [?1]", "[not read]"], unclear: [{ id: 1, options: ["deltoid", "dental"] }], missing: "The bottom is cut off." };
  const out = { ...output, cards: [{ ...cards[0], sources: [2] }, { type: "done_today", title: "Đã tiêm ngừa cúm", text: "Hôm nay đã tiêm vắc-xin cúm.", sources: [3] }], family_summary: [{ text: "Metformin and a flu shot.", sources: [2, 3] }], flags: [], red_flag: false };
  const { sent } = await providers(page, [{ body: read }, { body: out }], [{ body: { cards: [back[0], { title: "Got the flu shot", text: "Today got the flu shot." }] } }]);
  await addKeys(page);
  await you(page).getByText("Add photos").click();
  await page.getByLabel("Choose photos").setInputFiles("app/apple-icon.png");
  await expect(you(page).getByRole("img", { name: "Page 1" })).toBeVisible();
  await page.getByLabel("Name").fill("Tran Thi Lan");
  await page.getByLabel(/Birth date/).fill("03/02/1948");
  await page.getByLabel("This note is made up").check();
  await press(page, "Read the note");
  await expect(you(page)).toContainText("The bottom is cut off.");
  await press(page, "Continue with what's readable");
  await expect(you(page).getByRole("button", { name: "Pick one to continue" })).toBeDisabled();
  await axe(page, "word");
  await you(page).getByText("I can't read it either").click();
  await press(page, "Confirm");
  await expect(you(page)).toContainText("Not read. Part of that line couldn't be read.");
  await expect(you(page)).toContainText("The note also says: \u201cCont metformin 500 mg PO BID\u201d");
  await expect(you(page)).not.toContainText("Metformin and a flu shot.");
  expect(sent[1].body).toContain("L [not read]");
  // A source opens the note at its line, and the line leads back.
  await you(page).getByRole("button", { name: /From note, line/ }).first().click();
  await expect(you(page).getByRole("tab", { name: "Note" })).toHaveAttribute("aria-selected", "true");
  for (const tab of ["Cards", "Ask", "Summary"]) {
    await you(page).getByRole("tab", { name: tab }).click();
    await axe(page, `phone results, ${tab}`);
  }
  await press(page, "Review the cards");
  await expect(you(page)).toContainText("It uses a line that couldn't be fully read.");
  await press(page, "Use the plainer words: Metformin");
  await press(page, "Doesn't match: Metformin");
  await expect(you(page)).toContainText("Ask a professional interpreter");
  await press(page, "Go to approval");
  await expect(you(page)).toContainText("No cards are ready to share.");
  await expect(you(page).getByRole("button", { name: /Approve and share/ })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("cancel stops the run and nothing comes back later", async ({ page }) => {
  await providers(page, [{ body: output }], [{ body: { cards: back } }]);
  await addKeys(page);
  await page.unroute("https://generativelanguage.googleapis.com/**");
  await page.route("https://generativelanguage.googleapis.com/**", async (r) => {
    await new Promise((f) => setTimeout(f, 1500));
    await r.fulfill({ headers: cors, json: { candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(output) }] } }] } }).catch(() => {});
  });
  await startSample(page);
  await press(page, "Cancel");
  await page.waitForTimeout(2000);
  await expect(page.getByRole("heading", { name: "Add a made-up note" })).toBeVisible();
});

test("voice: you hear the card first, and your loved one hears the same clip", async ({ page }) => {
  test.setTimeout(60_000);
  const { strangers } = await providers(page, [{ body: output }], [{ body: { cards: back } }]);
  const spoken: { key: string; text: string }[] = [];
  let fail = true;
  await page.route("https://generativelanguage.googleapis.com/v1beta/interactions", async (r) => {
    if (r.request().method() === "OPTIONS") return r.fulfill({ headers: cors });
    if (fail) {
      fail = false;
      return r.fulfill({ status: 400, headers: cors, json: { error: { message: "no" } } });
    }
    const b = r.request().postDataJSON();
    spoken.push({ key: r.request().headers()["x-goog-api-key"], text: b.input[0].content[0].text });
    return r.fulfill({ headers: cors, json: { steps: [{ type: "model_output", content: [{ type: "audio", data: fs.readFileSync("public/audio/vi-metformin.mp3").toString("base64") }] }] } });
  });
  const playing = () => page.evaluate(() => [...document.querySelectorAll("audio")].filter((a) => !a.paused).map((a) => a.src));
  await addKeys(page);
  await startSample(page);
  await press(page, "Review the cards");
  // A held card has no voice to share.
  await expect(you(page).getByRole("button", { name: /^Hear it/ })).toHaveCount(1);
  await press(page, "Use the plainer words: Metformin");
  await expect(you(page).getByRole("button", { name: /^Hear it/ })).toHaveCount(2);
  await press(page, "Hear it: Metformin");
  await expect(you(page).getByRole("alert")).toContainText("The voice didn't load");
  await press(page, "Hear it: Metformin");
  await expect(you(page).getByRole("button", { name: "Pause: Metformin" })).toBeVisible();
  const [mine] = await playing();
  expect(mine).toMatch(/^blob:/);
  expect(spoken).toEqual([{ key: GEMINI, text: "Metformin.\nDùng năm trăm mi-li-gam, sáng và tối cùng bữa ăn.\nĐể Thuốc giúp giảm đường trong máu." }]);
  await axe(page, "check, with a voice playing");

  await press(page, "It matches: Metformin");
  await press(page, "It matches: Khi nào gọi 911");
  await press(page, "Go to approval");
  await press(page, "Approve and share 2 cards");
  await them(page).getByRole("button", { name: "Nghe" }).click({ timeout: 15_000 });
  await expect(them(page).getByRole("button", { name: "Dừng" })).toBeVisible();
  expect(await playing()).toEqual([mine]);
  expect(spoken).toHaveLength(1);
  await them(page).getByRole("button", { name: "Tiếp" }).click();
  await expect.poll(playing).toEqual([]);
  expect(strangers).toEqual([]);
});

test("leaving the page locks the keys", async ({ page }) => {
  await providers(page, [{ body: output }], [{ body: { cards: back } }]);
  await addKeys(page);
  await page.getByRole("link", { name: "Back to the demo" }).click();
  await expect(page.getByRole("heading", { name: "Understand the visit note, together." })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Unlock your keys" })).toBeVisible();
});

test("a card with no time: a caregiver sets a named time, checks it again, and then it can be shared", async ({ page }) => {
  test.setTimeout(60_000);
  const timed = { ...output, cards: [cards[0], { ...cards[1], take: "1 viên (5 mg), 1 lần mỗi ngày", time_pending: true }, cards[2]] };
  const timedBack = [back[0], { title: "Amlodipine", take: "1 tablet (5 mg), once a day" }, back[2]];
  const { strangers } = await providers(page, [{ body: timed }], [{ body: { cards: timedBack } }]);
  await addKeys(page);
  await startSample(page);
  await press(page, "Review the cards");
  const set = you(page).locator("[data-set-time]");
  await expect(you(page)).toContainText("Time not set");
  await expect(you(page).getByRole("button", { name: "It matches: Amlodipine" })).toHaveCount(0);
  await expect(you(page).getByRole("button", { name: "1 card left to check" })).toBeDisabled();
  await axe(page, "check, time not set");
  await press(page, "Use the plainer words: Metformin");

  await set.getByRole("button", { name: "Morning" }).click();
  await expect(set.getByRole("button", { name: "Morning" })).toHaveAttribute("aria-pressed", "true");
  await expect(set.getByRole("status")).toContainText("Time set by a caregiver: in the morning.");
  await expect(you(page)).toContainText("1 viên (5 mg), 1 lần mỗi ngày, buổi sáng");
  await expect(you(page)).toContainText("1 tablet (5 mg), once a day, in the morning");
  await expect(you(page)).not.toContainText("Time not set");
  await press(page, "It matches: Amlodipine");
  // A new time undoes your check: the card says something new.
  await set.getByRole("button", { name: "Evening" }).click();
  await expect(you(page)).toContainText("1 lần mỗi ngày, buổi tối");
  await expect(you(page).getByRole("button", { name: "It matches: Amlodipine" })).toHaveAttribute("aria-pressed", "false");
  await axe(page, "check, time set");
  await press(page, "It matches: Amlodipine");
  await press(page, "It matches: Metformin");
  await press(page, "It matches: Khi nào gọi 911");
  await press(page, "Go to approval");
  await press(page, "Approve and share 3 cards");
  await expect(them(page)).toContainText("Metformin", { timeout: 15_000 });
  await them(page).getByRole("button", { name: "Tiếp" }).click();
  await expect(them(page)).toContainText("buổi tối");
  expect(strangers).toEqual([]);
});

test("ask about the note: answers show only after code checks them, with lines; 911 first; Add to questions", async ({ page }) => {
  test.setTimeout(60_000);
  const good = { kind: "answer", rows: [{ text: "Keep taking metformin 500 mg, morning and evening, with meals.", sources: [7] }], add: null };
  const madeUp = { kind: "answer", rows: [{ text: "Metformin went up to 1000 mg.", sources: [7] }], add: null };
  const refusal = { kind: "refusal", rows: [{ text: "I can only explain what the note says. That's a question for their doctor.", sources: [] }], add: "Is she getting worse?" };
  const chest = { kind: "answer", rows: [{ text: "The note says to call 911 for chest pain.", sources: [9] }], add: null };
  const { sent, strangers } = await providers(page, [{ body: output }, { body: good }, { body: madeUp }, { body: refusal }, { body: chest }], [{ body: { cards: back } }]);
  await addKeys(page);
  await startSample(page);
  await you(page).getByRole("tab", { name: "Ask" }).click();
  const ask = you(page).locator("[data-own-chat]");
  await expect(ask).toContainText("Live answers from Gemini, checked by Bridge");
  await expect(ask).toContainText("Not evaluated");
  await axe(page, "chat, empty");

  // A checked answer, with its line on tap.
  const input = ask.getByLabel("Your question about the note");
  await input.fill("Is she still on metformin?");
  await input.press("Enter");
  await expect(ask.locator('[data-kind="answer"]')).toContainText("500 mg");
  // Bridge's mark sits beside its message, still; the one by the question box shows its status.
  await expect(ask.locator("[data-msg] [data-talking-mark] svg")).toHaveAttribute("data-mood", "rest");
  await expect(ask.locator("[data-ai-status]")).toHaveAttribute("data-ai-status", "ready");
  const [mark, box, send] = await Promise.all([ask.locator("[data-ai-status]"), input, ask.getByRole("button", { name: "Ask" })].map((l) => l.boundingBox()));
  expect(mark!.x + mark!.width).toBeLessThanOrEqual(box!.x);
  expect(box!.x + box!.width).toBeLessThanOrEqual(send!.x);
  await ask.getByRole("button", { name: /From note, line 7/ }).click();
  await expect(ask.locator('[data-chat-line="7"]')).toContainText("Cont metformin 500 mg PO BID w/ meals.");
  // The question went to the writer model, fenced as data, with the numbered note.
  const asked = sent.at(-1)!;
  expect(asked.to).toBe("gemini");
  expect(asked.body).toContain("Is she still on metformin?");
  expect(asked.body).toContain("## Question");

  // A number its lines don't show: the answer never appears.
  await input.fill("Did the dose change?");
  await ask.getByRole("button", { name: "Ask" }).click();
  await expect(ask.locator('[data-kind="unchecked"]')).toContainText("I couldn't check that answer against the note");
  await expect(ask).not.toContainText("1000 mg");

  // Only the newest message has the mark beside it.
  await expect(ask.locator("[data-msg] [data-talking-mark]")).toHaveCount(1);
  await expect(ask.locator("[data-msg]").last().locator("[data-talking-mark]")).toHaveCount(1);
  // A refusal, then Add to questions.
  await input.fill("Is she getting worse?");
  await input.press("Enter");
  await expect(ask.locator('[data-kind="refusal"]')).toContainText("Bridge explains, it doesn't judge");
  await ask.locator("[data-add]").click();
  await expect(ask.locator("[data-saved-questions]")).toContainText("Is she getting worse?");
  await axe(page, "chat, answered");

  // Over 300 characters: it says so, and nothing can be sent, by button or by Enter.
  const before = sent.length;
  await input.fill("x".repeat(301));
  await expect(ask).toContainText("Keep it under 300 characters.");
  await expect(ask.getByRole("button", { name: "Ask" })).toBeDisabled();
  await input.press("Enter");
  await expect(input).toHaveValue("x".repeat(301));
  expect(sent.length).toBe(before);
  await input.fill("x".repeat(300));
  await expect(ask.getByRole("button", { name: "Ask" })).toBeEnabled();

  // A 911 word in the question: the page's 911 card comes into view, the mark steps out.
  await input.fill("She has chest pain right now");
  await input.press("Enter");
  await expect(ask.locator('[role="alert"]')).toContainText("call 911");
  await expect(you(page).locator("[data-own-911]")).toBeInViewport();
  await expect(ask.locator("[data-talking-mark]")).toHaveCount(0);
  await expect(ask.locator('[data-kind="answer"]').last()).toContainText("call 911 for chest pain");

  expect(strangers).toEqual([]);
  for (const s of sent) expect(`${s.url}${s.body}`).not.toMatch(/test-(claude|gemini)-key/);
  expect(await page.locator('a[href^="tel:"], a[href^="sms:"]').count()).toBe(0);
});

test("ask: if an answer fails, Bridge's mark goes back to its last real message", async ({ page }) => {
  const good = { kind: "answer", rows: [{ text: "Keep taking metformin 500 mg, morning and evening, with meals.", sources: [7] }], add: null };
  await providers(page, [{ body: output }, { body: good }, { status: 401, body: "API key not valid" }], [{ body: { cards: back } }]);
  await addKeys(page);
  await startSample(page);
  await you(page).getByRole("tab", { name: "Ask" }).click();
  const ask = you(page).locator("[data-own-chat]");
  const input = ask.getByLabel("Your question about the note");
  await input.fill("Is she still on metformin?");
  await input.press("Enter");
  // One question at a time: the next one only sends once this answer is in.
  await expect(ask.locator('[data-kind="answer"]')).toContainText("500 mg");
  await expect(ask.locator("[data-msg]").first().locator("[data-talking-mark]")).toHaveCount(1);
  await input.fill("What about her blood pressure?");
  await input.press("Enter");
  await expect(ask.locator('[data-state="error"]')).toContainText("didn't accept the key");
  await expect(ask.locator("[data-msg] [data-talking-mark]")).toHaveCount(1);
  await expect(ask.locator("[data-msg]").first().locator("[data-talking-mark]")).toHaveCount(1);
  await expect(ask.locator("[data-ai-status]")).toHaveAttribute("data-ai-status", "ready");
});

test("reduced motion: the own-key chat's thinking mark holds a still pose", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const good = { kind: "answer", rows: [{ text: "Keep taking metformin 500 mg, morning and evening, with meals.", sources: [7] }], add: null };
  await providers(page, [{ body: output }, { body: good }], [{ body: { cards: back } }]);
  // Hold the answer so the thinking pose can be seen.
  let release = () => {};
  const held = new Promise<void>((r) => (release = r));
  await page.route("https://generativelanguage.googleapis.com/**", async (route) => {
    if (!route.request().postData()?.includes("## Question")) return route.fallback();
    await held;
    return route.fallback();
  });
  await addKeys(page);
  await startSample(page);
  await you(page).getByRole("tab", { name: "Ask" }).click();
  const ask = you(page).locator("[data-own-chat]");
  await ask.getByLabel("Your question about the note").fill("Is she still on metformin?");
  await ask.getByLabel("Your question about the note").press("Enter");
  const mark = ask.locator('[data-ai-status="thinking"] svg');
  await expect(mark).toHaveAttribute("data-mood", "thinking");
  const a = await mark.evaluate((e) => e.innerHTML);
  await page.waitForTimeout(500);
  expect(await mark.evaluate((e) => e.innerHTML)).toBe(a);
  release();
  await expect(ask.locator('[data-kind="answer"]')).toHaveCSS("animation-name", "none");
});

test("911 card: only the signs on the note's 911 line; a low blood sugar sign elsewhere isn't one", async ({ page }) => {
  await providers(page, [{ body: output }], [{ body: { cards: back } }]);
  await addKeys(page);
  await press(page, "Fill in a made-up example");
  const box = you(page).locator("textarea");
  const text = await box.inputValue();
  await box.fill(text.replace(" RTC/911", " Hypoglycemia sx reviewed: shaky, sweaty, confused -> eat\n   sugar, recheck.\n RTC/911"));
  await page.getByLabel("This note is made up").check();
  await press(page, "Read the note");
  await expect(page.getByRole("heading", { name: "The visit, in plain words" })).toBeVisible();
  const card = you(page).locator("[data-own-911]");
  await expect(card).toContainText("chest pain, trouble breathing, or fainting.");
  await expect(card).toContainText("Note line 11: RTC/911: CP, SOB, syncope.");
  await expect(card).not.toContainText("confus");
});

test("the tricky term: left alone, the card stays held and never reaches your loved one", async ({ page }) => {
  await providers(page, [{ body: output }], [{ body: { cards: [{ ...back[0], for: "Low blood sugar" }, back[1], back[2]] } }]);
  await addKeys(page);
  await startSample(page);
  await press(page, "Review the cards");
  // Read back as "low blood sugar", the plainer words would be a guess, so they aren't offered.
  await expect(you(page)).toContainText("can be read as “low blood sugar”");
  await expect(you(page).getByRole("button", { name: /Use the plainer words/ })).toHaveCount(0);
  await press(page, "It matches: Khi nào gọi 911");
  await press(page, "Go to approval");
  await expect(you(page).getByRole("button", { name: "Approve and share 1 card" })).toBeVisible();
});
