import { expect, test, type Page } from "@playwright/test";

// The family update and the questions for the next visit. You see the exact text before
// you copy it; Bridge never sends it.

const you = (page: Page) => page.locator('[data-side="you"]');
const press = (page: Page, name: string | RegExp) => you(page).getByRole("button", { name }).click();

async function axe(page: Page) {
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  return page.evaluate(async () => {
    const { axe } = window as unknown as { axe: { run: (d: Document) => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } };
    return (await axe.run(document)).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 160)).join(" | ")}`);
  });
}

async function toShared(page: Page, opts: { missing?: boolean; remove?: string } = {}) {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app");
  await press(page, "Start the demo");
  await press(page, "Skip setup");
  if (opts.missing) {
    await press(page, "Try a photo with a part missing");
    await press(page, "Continue with what's readable");
    await press(page, "Skip the replay"); // no word to check: line 17 isn't in the photo
  } else {
    await press(page, "Use the demo note");
    await press(page, "Skip the replay");
    await you(page).getByRole("radio", { name: "deltoid" }).click();
    await press(page, "Confirm: deltoid");
    await press(page, "Skip the replay");
  }
  if (opts.remove) {
    await you(page).getByRole("tab", { name: "Ask", exact: true }).click();
    await you(page).locator(`[data-question="${opts.remove}"]`).getByRole("button", { name: "Remove" }).click();
  }
  await press(page, "Review the translation");
  await press(page, "Use the plainer words");
  await press(page, "Go to approval");
  await expect(you(page).locator("[data-update-text]")).toHaveCount(0); // nothing before it's shared
  await press(page, /Approve and share/);
  await expect(you(page).locator("[data-update-text]")).toBeVisible({ timeout: 15_000 });
}

test("the family update: the summary's own words with their note lines, copied only when you tap", async ({ page }) => {
  test.setTimeout(60_000);
  await toShared(page);
  const shown = (await you(page).locator("[data-update-text]").innerText()).replace(/\r\n/g, "\n");
  expect(shown.startsWith("Lan's visit with Dr. Rivera, November 18")).toBe(true);
  for (const s of ["What changed", "Watch for", "Next"]) expect(shown).toContain(`\n${s}\n`);
  expect(shown).toContain("• Medicine change: metformin increased to 500 mg twice a day with meals (breakfast and dinner) because blood sugar is not at goal. [note 11–12, 29, 34, 37]");
  expect(shown).toContain("[note 16]");
  expect(shown).not.toContain("Results");
  expect(shown).not.toMatch(/[*_#]|\u2014/); // plain text, no markdown, no em dashes
  // Every bullet has its note lines.
  for (const line of shown.split("\n").filter((l) => l.startsWith("•"))) expect(line).toMatch(/\[note [\d–, ]+\]$/);

  expect(await page.evaluate(() => navigator.clipboard.readText().catch(() => ""))).toBe("");
  await you(page).locator("[data-copy-update]").click();
  await expect(you(page)).toContainText("Copied. Paste it into your family chat.");
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n")).toBe(shown);
  // The page itself doesn't scroll: each box scrolls on its own.
  expect(await you(page).locator("[data-screen]").evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
  expect(await axe(page)).toEqual([]);
});

test("questions for the next visit: the list you kept, copied as a numbered list", async ({ page }) => {
  test.setTimeout(60_000);
  await toShared(page, { remove: "fatigue" });
  const list = you(page).locator("[data-saved-questions] li");
  await expect(list).toHaveCount(2);
  await expect(list.first()).toContainText("Should lisinopril 10 mg continue?");
  await expect(you(page).locator("[data-saved-questions]")).not.toContainText("tired");
  await you(page).locator("[data-copy-questions]").click();
  await expect(you(page)).toContainText("Copied. Bring them to the visit.");
  const text = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n");
  expect(text.split("\n")).toEqual([
    "Questions for the next visit with Dr. Rivera",
    "1. Should lisinopril 10 mg continue? It's on the medicine list, but the plan doesn't mention it.",
    "2. Can we have a professional interpreter at the next visit, instead of the phone?",
  ]);
});

test("a missing part of the photo: those rows say not read, never filled in", async ({ page }) => {
  test.setTimeout(60_000);
  await toShared(page, { missing: true });
  const shown = await you(page).locator("[data-update-text]").innerText();
  expect(shown).toContain("• Not read: that part of the page was missing from the photo. [note 18, 38]");
  expect(shown).not.toContain("Return to clinic in 3 months");
});
