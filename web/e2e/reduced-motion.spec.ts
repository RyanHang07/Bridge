import { expect, test, type Locator, type Page } from "@playwright/test";

// Reduced motion on the app's screens: chat messages appear without the fade, and the talking mark holds
// a still pose for every mood it shows here (rest, smile on teach-back, thinking in the own-key chat).

test.use({ reducedMotion: "reduce" });
const you = (p: Page) => p.locator('[data-side="you"]');
const them = (p: Page) => p.locator('[data-side="loved-one"]');
const press = (p: Page, name: string | RegExp) => you(p).getByRole("button", { name }).click();

/** The mark doesn't move: its drawing is the same now and a moment later. */
async function still(mark: Locator) {
  const a = await mark.evaluate((e) => e.innerHTML);
  await mark.page().waitForTimeout(500);
  expect(await mark.evaluate((e) => e.innerHTML)).toBe(a);
}

test("reduced motion: chat answers don't fade in, and the mark holds still on teach-back", async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app");
  for (const n of ["Start the demo", "Skip setup", "Use the demo note", "Skip the replay"]) await press(page, n);
  await you(page).getByRole("radio", { name: "deltoid" }).click();
  await press(page, "Confirm: deltoid");
  await press(page, "Skip the replay");
  await you(page).getByRole("tab", { name: "Ask", exact: true }).click();
  await you(page).locator('[data-ask="changed"]').click();
  await expect(you(page).locator('[data-answer="changed"]')).toHaveCSS("animation-name", "none");
  await still(you(page).locator("[data-chat] [data-ai-status] svg"));

  for (const n of ["Review the translation", "Use the plainer words", "Go to approval", "Approve and share 4 cards"]) await press(page, n);
  await page.getByRole("button", { name: "Skip the wait" }).click();
  const next = them(page).getByRole("button", { name: "Tiếp" });
  await next.click();
  await next.click();
  await them(page).locator('[data-choice="meals"]').click();
  const mark = them(page).locator('svg[role="img"][data-mood]').first();
  await expect(mark).toHaveAttribute("data-mood", "smile");
  await still(mark);
});
