import { expect, test, type Page } from "@playwright/test";

// Questions for the clinic, the interpreter handoff, and the 911 card with the word
// to say plus the caregiver ping (simulated: nothing is dialled or sent).

const you = (page: Page) => page.locator('[data-side="you"]');
const them = (page: Page) => page.locator('[data-side="loved-one"]');
const press = (page: Page, name: string | RegExp) => you(page).getByRole("button", { name }).click();

async function axe(page: Page) {
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  return page.evaluate(async () => {
    const { axe } = window as unknown as { axe: { run: (d: Document) => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } };
    return (await axe.run(document)).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 160)).join(" | ")}`);
  });
}

async function toResults(page: Page, lang: "Tiếng Việt" | "Español" = "Tiếng Việt") {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app");
  if (lang === "Español") await page.getByRole("radio", { name: "Español" }).check({ force: true });
  await press(page, "Start the demo");
  await press(page, "Skip setup");
  await press(page, "Use the demo note");
  await press(page, "Skip the replay");
  await you(page).getByRole("radio", { name: "deltoid" }).click();
  await press(page, "Confirm: deltoid");
  await press(page, "Skip the replay");
}

test("questions for the clinic: from the flags, editable, removable, restorable", async ({ page }) => {
  await toResults(page);
  await you(page).getByRole("tab", { name: "Ask", exact: true }).click();
  const list = you(page).locator("[data-clinic]");
  await expect(list.locator("[data-question]")).toHaveCount(3);
  for (const id of ["lisinopril", "fatigue", "interpreter"]) await expect(list.locator(`[data-question="${id}"]`)).toBeVisible();
  // Vietnamese: the AI didn't flag the phone interpreter, so the demo says it was added by hand.
  await expect(list.locator('[data-question="interpreter"]')).toContainText("Added by hand for the demo");
  await expect(list.locator('[data-question="fatigue"]')).toContainText("Line 5");

  await list.getByRole("button", { name: /^Edit: .*tired/ }).click();
  await list.locator("textarea").fill("She has been very tired for 2 weeks. Is that from the new dose?");
  await list.getByRole("button", { name: "Save" }).click();
  await expect(list.locator('[data-question="fatigue"]')).toContainText("Is that from the new dose?");

  await list.getByRole("button", { name: /^Remove: Should lisinopril/ }).click();
  await expect(list.locator("[data-question]")).toHaveCount(2);
  await list.getByText("Removed (1)").click();
  await list.getByRole("button", { name: /^Restore: Should lisinopril/ }).click();
  await expect(list.locator("[data-question]")).toHaveCount(3);
  expect(await axe(page)).toEqual([]);
});

test("Spanish: the model flagged the interpreter itself, and the check shows a labelled handoff example", async ({ page }) => {
  await toResults(page, "Español");
  await you(page).getByRole("tab", { name: "Ask", exact: true }).click();
  const interp = you(page).locator('[data-question="interpreter"]');
  await expect(interp).toBeVisible();
  await expect(interp).not.toContainText("Added by hand");
  await press(page, "Review the translation");
  await you(page).getByText("Learn more", { exact: true }).click();
  await expect(you(page).locator("[data-handoff-example]")).toContainText("Example, not from this note");
});

test("interpreter handoff: keeping the weak line holds only that line, unvoiced, and adds a question", async ({ page }) => {
  await toResults(page);
  await press(page, "Review the translation");
  await press(page, "Keep as is");
  await expect(you(page).locator("[data-handoff]")).toContainText("This one matters too much to guess. Ask for an interpreter at the next visit.");
  await press(page, "Go to approval");
  await expect(you(page).locator("[data-held-line]")).toContainText('Metformin 500 mg · the "For" line');
  await expect(you(page).getByRole("button", { name: "Approve and share 4 cards" })).toBeVisible();
  await press(page, "Approve and share 4 cards");
  await page.getByRole("button", { name: "Skip the wait" }).click();
  await them(page).getByRole("button", { name: "Tiếp" }).click();
  await expect(them(page)).toContainText("Dòng này chờ người phiên dịch.");
  await expect(them(page)).not.toContainText("Hạ đường huyết");
  await expect(them(page).getByRole("button", { name: "Nghe" })).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
});

test("911: the word to say, then 'Let them know?' and a simulated text that says tapped, never called", async ({ page }) => {
  await toResults(page);
  for (const n of ["Review the translation", "Use the plainer words", "Go to approval", "Approve and share 4 cards"]) await press(page, n);
  await page.getByRole("button", { name: "Skip the wait" }).click();
  for (let i = 0; i < 3; i++) await them(page).getByRole("button", { name: "Tiếp" }).click(); // hello, medicine, its check
  const card = them(page).locator('[role="note"]').filter({ hasText: "911" });
  await expect(card.locator("[data-say]")).toContainText("“Vietnamese”");
  await expect(card.getByRole("button")).toHaveCount(1); // one action only
  await expect(card).toHaveCSS("animation-name", "none");
  await card.getByRole("button", { name: "Gọi 911" }).click();
  await expect(them(page).locator("[data-ping]")).toContainText("Báo cho Kevin biết nhé?");
  expect(await axe(page)).toEqual([]);
  await them(page).getByRole("button", { name: "Nhắn tin" }).click();
  await expect(them(page)).toContainText("Simulated. No call or message was sent.");
  const notice = you(page).locator("[data-ping-notice]");
  await expect(notice).toContainText(/Lan tapped Call 911 at \d{1,2}:\d{2} [AP]M\. Bridge can't tell if the call went through\. Please call now\./);
  await expect(notice).toContainText("Simulated. No call or message was sent.");
  await expect(notice).not.toContainText(/called/i);
  await expect(page.locator('a[href^="tel:"], a[href^="sms:"]')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  await notice.getByRole("button", { name: "Got it" }).click();
  await expect(notice).toHaveCount(0);
});
