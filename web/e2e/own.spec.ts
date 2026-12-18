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
  await expect(you(page).getByText("This note mentions 911 signs")).toBeVisible();
  await expect(you(page)).toContainText("Ask the caregiver about this.");
  await you(page).getByRole("button", { name: /From note, line 10/ }).click();
  await expect(you(page).locator('[data-line="10"]')).toHaveAttribute("aria-pressed", "true");
  await axe(page, "results");

  await press(page, "Check the cards");
  await expect(you(page)).toContainText("Written by Gemini, translated back by Claude");
  await expect(you(page)).toContainText("also the usual word for low blood sugar");
  await expect(you(page)).toContainText("A number changed when it was translated back");
  await expect(you(page).getByRole("button", { name: "It matches: Amlodipine" })).toHaveCount(0);
  await expect(you(page).getByRole("button", { name: "2 cards left to check" })).toBeDisabled();
  await axe(page, "check");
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
  await expect(you(page).getByText("This note mentions 911 signs")).toBeVisible();
  await press(page, "Try again");
  await press(page, "Check the cards");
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
  await press(page, "Check the cards");
  await expect(you(page)).toContainText("It uses a line that couldn't be fully read.");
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
  await press(page, "Check the cards");
  // A held card has no voice to share.
  await expect(you(page).getByRole("button", { name: /^Hear it/ })).toHaveCount(2);
  await press(page, "Hear it: Metformin");
  await expect(you(page).getByRole("alert")).toContainText("The voice didn't load");
  await press(page, "Hear it: Metformin");
  await expect(you(page).getByRole("button", { name: "Pause: Metformin" })).toBeVisible();
  const [mine] = await playing();
  expect(mine).toMatch(/^blob:/);
  expect(spoken).toEqual([{ key: GEMINI, text: "Metformin.\nDùng năm trăm mi-li-gam, sáng và tối cùng bữa ăn.\nĐể Hạ đường huyết." }]);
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
