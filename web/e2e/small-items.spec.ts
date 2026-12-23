import { expect, test, type Page } from "@playwright/test";

// The summary follows the pronoun picked in setup, and a caregiver can set the
// held amlodipine card's time, so it reaches their phone in Bridge's fixed words.

const you = (page: Page) => page.locator('[data-side="you"]');
const them = (page: Page) => page.locator('[data-side="loved-one"]');
const press = (page: Page, name: string | RegExp) => you(page).getByRole("button", { name }).click();

async function setUp(page: Page, title: RegExp) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app");
  await press(page, "Start the demo");
  await them(page).getByRole("button", { name: /Español/ }).click();
  await them(page).getByRole("radio", { name: title }).check();
  await them(page).getByRole("button", { name: /Listo|Guardar/ }).click();
  await press(page, "Use the code on their phone");
  await press(page, "Connect");
  await press(page, "Use the demo note");
  await press(page, "Skip the replay");
  await you(page).getByRole("radio", { name: "deltoid" }).click();
  await press(page, "Confirm: deltoid");
  await press(page, "Skip the replay");
}

for (const [title, want, not] of [
  [/^Don\b/, "His high blood pressure is well controlled.", /\b(she|her)\b/i],
  [/Solo el nombre/, "They said they have no chest pain", /\b(she|her)\b/i],
] as const) {
  test(`the summary follows the pronoun from setup (${title.source})`, async ({ page }) => {
    await setUp(page, title);
    const summary = you(page).getByRole("region", { name: "For the family" });
    await summary.getByText(/More from the visit/).click();
    await expect(summary).toContainText(want);
    await expect(summary).not.toContainText(not);
    // Facts stay word for word: only the pronoun changed.
    await expect(summary).toContainText("Keep taking amlodipine 5 mg once a day.");
  });
}

test("a caregiver sets the amlodipine time; it's shared and shows on their phone in fixed words", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app");
  await press(page, "Start the demo");
  await press(page, "Skip setup");
  await press(page, "Use the demo note");
  await press(page, "Skip the replay");
  await you(page).getByRole("radio", { name: "deltoid" }).click();
  await press(page, "Confirm: deltoid");
  await press(page, "Skip the replay");
  await press(page, "Review the translation");
  await press(page, "Use the plainer words");
  await press(page, "Go to approval");
  await expect(you(page).getByRole("button", { name: "Approve and share 4 cards" })).toBeVisible();
  await you(page).getByRole("button", { name: "Evening" }).click();
  await expect(you(page).getByRole("button", { name: "Evening" })).toHaveAttribute("aria-pressed", "true");
  await expect(you(page)).toContainText("Amlodipine 5 mg, in the evening");
  await expect(you(page)).toContainText("Time set by a caregiver: in the evening.");
  await press(page, "Approve and share 5 cards");
  await press(page, "Undo").catch(() => {});
  await press(page, "Approve and share 5 cards");
  // Skip the 10 seconds with the walkthrough's own button.
  await page.locator('section[aria-label="Walkthrough"]').getByRole("button", { name: "Skip the wait" }).click();
  const next = () => them(page).locator('[data-tap="ba-next"]').click();
  await next(); // hello to metformin
  await next(); // to the metformin teach-back
  await next(); // teach-back skipped, to amlodipine
  await expect(them(page)).toContainText("1 viên (5 mg), 1 lần mỗi ngày, buổi tối");
  await expect(them(page)).toContainText("Không đổi");
  await expect(them(page)).toContainText("Bản dịch AI, chưa có người phiên dịch xem lại.");
  await expect(them(page).locator('[data-tap="ba-listen"]')).toHaveCount(0);
  await next();
  await expect(them(page).locator("[data-teach]")).toHaveCount(0);
});
