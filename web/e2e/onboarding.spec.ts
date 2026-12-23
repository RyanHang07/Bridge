import { expect, test, type Page } from "@playwright/test";

// Onboarding: a helper sets up the loved one's phone (name, what to call them), it shows a pairing
// code, and you enter it on your side. Demo only: nothing is sent.

const you = (page: Page) => page.locator('[data-side="you"]');
const them = (page: Page) => page.locator('[data-side="loved-one"]');

async function axe(page: Page) {
  await page.waitForTimeout(400); // let the step tracker's words finish fading in
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  return page.evaluate(async () => {
    const { axe } = window as unknown as { axe: { run: (d: Document) => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } };
    return (await axe.run(document)).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 160)).join(" | ")}`);
  });
}

test("their phone first, then the code on your side; the name and pronoun carry through", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app");
  await you(page).getByRole("button", { name: "Start the demo" }).click();

  // Your side waits for their phone.
  await expect(you(page).getByRole("button", { name: "Use the code on their phone" })).toBeDisabled();
  await expect(you(page)).toContainText("Set up their phone first");

  // First use: their phone asks for a language, each name in its own language (no flags).
  await expect(them(page).getByRole("heading", { name: /Chọn ngôn ngữ/ })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await them(page).getByRole("button", { name: /Español/ }).click();
  await expect(page.getByRole("radio", { name: "Español" })).toBeChecked();
  await expect(them(page).getByRole("heading", { name: "Configurar Bridge" })).toBeVisible();
  await page.getByRole("radio", { name: "Tiếng Việt" }).check({ force: true });
  // The helper fills in their phone (Vietnamese).
  const name = them(page).locator("[data-their-name]");
  await name.fill("Minh");
  await them(page).getByRole("radio", { name: /Ông/ }).check();
  await expect(them(page)).toContainText("Ông Minh ơi,");
  await them(page).getByRole("radio", { name: /Chỉ gọi tên/ }).check();
  await expect(them(page)).toContainText("Minh ơi,");
  await them(page).getByRole("radio", { name: /Ông/ }).check();
  expect(await axe(page)).toEqual([]);
  await them(page).getByRole("button", { name: "Xong" }).click();
  await expect(them(page).locator("[data-pair-code]")).toHaveText("482 615");

  // A wrong code says so; the right one connects.
  await you(page).locator("[data-pair-input]").fill("111111");
  await you(page).getByRole("button", { name: "Connect" }).click();
  await expect(you(page)).toContainText("That code doesn't match");
  await you(page).getByRole("button", { name: "Use the code on their phone" }).click();
  await you(page).getByRole("button", { name: "Connect" }).click();
  await expect(you(page).getByRole("heading", { name: "Add the visit note" })).toBeVisible();
  await expect(them(page)).toContainText("Nothing here yet");

  // The chat asks about "him".
  await you(page).getByRole("button", { name: "Use the demo note" }).click();
  await you(page).getByRole("button", { name: "Skip the replay" }).click();
  await you(page).getByRole("radio", { name: "deltoid" }).click();
  await you(page).getByRole("button", { name: "Confirm: deltoid" }).click();
  await you(page).getByRole("button", { name: "Skip the replay" }).click();
  await you(page).getByRole("tab", { name: "Ask", exact: true }).click();
  await expect(you(page).locator('[data-ask="lisinopril"]')).toHaveText("Is he still taking lisinopril?");
  await expect(page.locator('a[href^="tel:"], a[href^="sms:"]')).toHaveCount(0);
});

test("phone: one screen at a time, with a way to their phone and back; skip fills the made-up family", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/app");
  await you(page).getByRole("button", { name: "Start the demo" }).click();
  expect(await axe(page)).toEqual([]);
  await you(page).getByRole("button", { name: "Show their phone" }).click();
  await them(page).getByRole("button", { name: /Tiếng Việt/ }).click();
  await expect(them(page).getByRole("button", { name: "Xong" })).toBeVisible();
  await page.getByRole("radio", { name: "You", exact: true }).check({ force: true });
  await you(page).getByRole("button", { name: "Skip setup" }).click();
  await expect(you(page).getByRole("heading", { name: "Add the visit note" })).toBeVisible();
});
