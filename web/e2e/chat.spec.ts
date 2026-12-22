import { expect, test, type Page } from "@playwright/test";

// "Ask about this note" (demo mode): recorded answers from case 1, sources on every answer,
// the 911 check first, "The note doesn't say" with Add to questions, a kind refusal, typing off.
const you = (page: Page) => page.locator('[data-side="you"]');
const press = (page: Page, name: string | RegExp) => you(page).getByRole("button", { name }).click();
/** Asks a recorded question, opening "N more" first if it isn't among the chips shown. */
async function ask(page: Page, id: string) {
  const chip = you(page).locator(`[data-ask="${id}"]`);
  if (!(await chip.count())) await you(page).locator("[data-more]").click();
  await chip.click();
}

async function axe(page: Page) {
  await page.waitForTimeout(300);
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  return page.evaluate(async () => {
    const { axe } = window as unknown as { axe: { run: (d: Document) => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } };
    return (await axe.run(document)).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 160)).join(" | ")}`);
  });
}

async function toResults(page: Page, missing = false) {
  await press(page, "Start the demo");
  await press(page, "Skip setup");
  if (missing) {
    await press(page, "Try a photo with a part missing");
    await press(page, "Continue with what's readable");
    await press(page, "Skip the replay");
  } else {
    await press(page, "Use the demo note");
    await press(page, "Skip the replay");
    await you(page).getByRole("radio", { name: "deltoid" }).click();
    await press(page, "Confirm: deltoid");
    await press(page, "Skip the replay");
  }
  await expect(you(page).getByRole("heading", { name: "Today's visit, in plain words" })).toBeVisible();
}

/** Desktop: the right column's Ask tab. Phone: the fourth tab. */
async function openAsk(page: Page) {
  const tab = you(page).getByRole("tab", { name: "Ask", exact: true });
  await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
  await expect(you(page).locator("[data-chat]")).toBeVisible();
}

for (const size of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "phone", width: 390, height: 844 },
]) {
  test(`${size.name}: recorded answers come with their note lines, and typing is off`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto("/app");
    await toResults(page);
    await openAsk(page);
    await expect(you(page).locator("[data-chat]")).toContainText("Recorded answers from the demo note");

    await ask(page, "changed");
    const a = you(page).locator('[data-answer="changed"]');
    await expect(a).toContainText("500 mg once a day to 500 mg twice a day, with breakfast and dinner");
    await expect(a).toContainText("7.6 to 8.4");
    // A source opens its lines right under the sentence.
    await a.getByRole("button", { name: /\[11–12, 37\]/ }).click();
    await expect(a.locator('[data-chat-line="12"]')).toContainText("500 mg PO BID w/ meals");

    // Typing is off: no text box, a link to own-key mode instead. The demo never dials or texts.
    await expect(you(page).locator("[data-chat] textarea, [data-chat] input")).toHaveCount(0);
    await expect(you(page).locator("[data-typing-off] a")).toHaveAttribute("href", "/app/own");
    await expect(page.locator('a[href^="tel:"], a[href^="sms:"]')).toHaveCount(0);
    expect(await axe(page)).toEqual([]);
  });
}

test("the note doesn't say: it's on your questions, and Add puts a new one on the list, once", async ({ page }) => {
  await page.goto("/app");
  await toResults(page);
  await openAsk(page);
  // Lisinopril is already a question from the flags.
  await ask(page, "lisinopril");
  const a = you(page).locator('[data-answer="lisinopril"]');
  await expect(a).toHaveAttribute("data-kind", "unknown");
  await expect(a).toContainText("The note doesn't say.");
  await expect(a).toContainText("On your questions for the clinic");
  await expect(you(page).locator("[data-chat]")).toContainText("3 questions for the clinic");
  await ask(page, "worse");
  await you(page).locator('[data-answer="worse"]').getByRole("button", { name: "Add to questions" }).click();
  await expect(you(page).locator('[data-answer="worse"]')).toContainText("On your questions for the clinic");
  await expect(you(page).locator("[data-chat]")).toContainText("4 questions for the clinic");
  await expect(you(page).locator('[data-question="worse"]')).toContainText("Is she getting worse?");
  // The list survives a trip to another tab and back.
  await you(page).getByRole("tab", { name: /^(Note|Summary)$/ }).first().click();
  await openAsk(page);
  await expect(you(page).locator("[data-chat]")).toContainText("4 questions for the clinic");
});

test("a diagnosis question gets a kind refusal, with no facts and no sources", async ({ page }) => {
  await page.goto("/app");
  await toResults(page);
  await openAsk(page);
  await ask(page, "worse");
  const a = you(page).locator('[data-answer="worse"]');
  await expect(a).toHaveAttribute("data-kind", "refusal");
  await expect(a).toContainText("I can only explain what the note says.");
  await expect(a.getByRole("button", { name: /^\[/ })).toHaveCount(0);
  await expect(a.getByRole("button", { name: "Add to questions" })).toBeVisible();
});

test("a 911 phrase brings the 911 card into view: one card, still, with no talking mark beside it", async ({ page }) => {
  await page.goto("/app");
  await toResults(page);
  await openAsk(page);
  // Before any question: one mark, by the box at the bottom.
  await expect(you(page).locator("[data-chat] [data-talking-mark]")).toHaveCount(1);
  await expect(you(page).locator("[data-chat] [data-ai-status]")).toBeVisible();
  await ask(page, "chest");
  // The note has a 911 line, so its card is already on the page: the chat never adds a second one.
  await expect(you(page).locator("[data-chat-911]")).toHaveCount(0);
  await expect(you(page).locator('[role="note"]').filter({ hasText: "Call 911 for" })).toHaveCount(1);
  const card = you(page).locator("[data-page-911]");
  await page.waitForTimeout(700); // the one scroll
  await expect(card).toBeInViewport({ ratio: 0.9 });
  await expect(card.locator('[role="note"]')).toHaveCSS("animation-name", "none");
  await expect(you(page).locator("[data-chat] [role=alert]")).toContainText("Call 911");
  await expect(you(page).locator('[data-answer="chest"]')).toContainText("[16]");
  await expect(you(page).locator("[data-chat] [data-talking-mark]")).toHaveCount(0);
  await expect(page.locator('a[href^="tel:"], a[href^="sms:"]')).toHaveCount(0);
});

test("part of the page missing: the chat never reads the missing lines", async ({ page }) => {
  await page.goto("/app");
  await toResults(page, true);
  await openAsk(page);
  await ask(page, "deltoid");
  await expect(you(page).locator('[data-answer="deltoid"]')).toContainText("missing from the photo");
  await expect(you(page).locator('[data-answer="deltoid"]')).not.toContainText("upper arm");
  await ask(page, "next");
  const next = you(page).locator('[data-answer="next"]');
  await expect(next).toContainText("about 3 months");
  await expect(next).not.toContainText("BMP");
});

test("keyboard only: a question, its source, and Add to questions", async ({ page }) => {
  await page.goto("/app");
  await toResults(page);
  const tab = you(page).getByRole("tab", { name: "Ask", exact: true });
  await tab.focus();
  await page.keyboard.press("Enter");
  await you(page).locator('[data-ask="lisinopril"]').focus();
  await page.keyboard.press("Enter");
  const a = you(page).locator('[data-answer="lisinopril"]');
  await a.getByRole("button", { name: /\[13, 35\]/ }).focus();
  await page.keyboard.press("Enter");
  await expect(a.locator('[data-chat-line="35"]')).toBeVisible();
  await you(page).locator("[data-more]").focus();
  await page.keyboard.press("Enter");
  await you(page).locator('[data-ask="worse"]').focus();
  await page.keyboard.press("Enter");
  const w = you(page).locator('[data-answer="worse"]');
  await w.getByRole("button", { name: "Add to questions" }).focus();
  await page.keyboard.press("Enter");
  await expect(w).toContainText("On your questions for the clinic");
});
