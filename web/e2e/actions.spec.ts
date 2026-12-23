import { expect, test, type Page } from "@playwright/test";

// The way on is always in the same place, "with meals" stands out on
// both sides, and the review step says it's the review.

const you = (page: Page) => page.locator('[data-side="you"]');
const them = (page: Page) => page.locator('[data-side="loved-one"]');

for (const [width, height] of [
  [1440, 900],
  [1366, 768],
  [1366, 650], // the same laptop, less what the browser takes
  [390, 844],
] as const)
  test(`the main button stays put on every caregiver screen, ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/app");
    const phone = width < 768;
    const steps = [
      "Start the demo",
      "Connect",
      "Use the demo note",
      "Next step",
      "Check the word",
      /^(Pick a word|Confirm)/,
      "Next step",
      "Next step",
      "See the result",
      "Review the translation",
      /^(Pick the words first|Go to approval)/,
      /^Approve and share/,
    ];
    let spot: { right: number; bottom: number } | null = null;
    for (const [i, name] of steps.entries()) {
      const bar = you(page).locator("[data-actions]");
      const button = bar.getByRole("button").last();
      await expect(button, `step ${i}`).toBeInViewport({ ratio: 1 });
      await expect(button).toHaveText(name);
      const b = (await button.boundingBox())!;
      const at = { right: Math.round(b.x + b.width), bottom: Math.round(b.y + b.height) };
      spot ??= at;
      expect(Math.abs(at.right - spot.right), `${name}: right edge`).toBeLessThanOrEqual(1);
      expect(Math.abs(at.bottom - spot.bottom), `${name}: bottom edge`).toBeLessThanOrEqual(1);
      if (phone) expect(b.width).toBeGreaterThan(width - 48);
      if (name === "Connect") {
        await you(page).getByRole("button", { name: "Skip setup" }).click();
        continue;
      }
      if (i === 5) await you(page).getByRole("radio", { name: "deltoid" }).click();
      if (i === 10) await you(page).getByRole("button", { name: "Use the plainer words" }).click();
      if (i < steps.length - 1) await button.click();
    }
  });

test("with meals stands out on both sides, and the review says what can be changed", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app");
  for (const n of ["Start the demo", "Skip setup", "Use the demo note", "Skip the replay"]) await you(page).getByRole("button", { name: n }).click();
  await you(page).getByRole("radio", { name: "deltoid" }).click();
  for (const n of ["Confirm: deltoid", "Skip the replay"]) await you(page).getByRole("button", { name: n }).click();
  const meal = you(page).locator("[data-meal]");
  await expect(meal.first()).toHaveText("with meals");
  await you(page).getByRole("tab", { name: "Before sharing" }).click();
  await expect(meal.filter({ hasText: "with breakfast and with dinner" })).toBeVisible();
  await you(page).getByRole("button", { name: "Review the translation" }).click();
  await expect(you(page).getByRole("heading", { name: "Review the translation" })).toBeVisible();
  await expect(you(page).locator("[data-can-change]")).toContainText("the tricky words here, and the amlodipine time on the next screen");
  await expect(meal).toHaveText(["cùng bữa ăn", "with meals"]);
  await you(page).getByRole("button", { name: "Use the plainer words" }).click();
  await you(page).getByRole("button", { name: "Go to approval" }).click();
  // What stays behind is named beside the button.
  await expect(you(page).locator("[data-actions] [data-held-note]")).toHaveText("Not shared: Amlodipine 5 mg");
  await you(page).getByRole("button", { name: /^Approve and share/ }).click();
  await page.getByRole("button", { name: "Skip the wait" }).click();
  await them(page).getByRole("button", { name: "Tiếp" }).click();
  await expect(them(page).locator("[data-meal]")).toHaveText("cùng bữa ăn");
  await expect(them(page).locator("[data-meal-icon]")).toBeVisible();
});
