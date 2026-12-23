import { expect, test, type Page } from "@playwright/test";

// Keyboard only, on the app's screens: the chat, the questions, the family update, and teach-back on
// their phone. Every step is reached with Tab and pressed with Enter or Space, and focus is always visible.

const you = (p: Page) => p.locator('[data-side="you"]');
const them = (p: Page) => p.locator('[data-side="loved-one"]');

/** Tab until the focused element matches, inside the given side, then check its focus ring shows. */
async function tabTo(page: Page, side: "you" | "loved-one", match: (el: Element) => boolean, what: string) {
  for (let i = 0; i < 120; i++) {
    await page.keyboard.press("Tab");
    const hit = await page.evaluate(
      ([s, src]) => {
        const el = document.activeElement;
        if (!el?.closest(`[data-side="${s}"]`)) return false;
        return new Function("el", `return (${src})(el)`)(el) as boolean;
      },
      [side, match.toString()] as const,
    );
    if (hit) {
      const ring = await page.evaluate(() => {
        const s = getComputedStyle(document.activeElement!);
        return s.boxShadow !== "none" || (s.outlineStyle !== "none" && s.outlineWidth !== "0px");
      });
      expect(ring, `focus ring on ${what}`).toBe(true);
      return;
    }
  }
  throw new Error(`Tab never reached ${what}`);
}
const named = (n: string) => `(el) => el.innerText?.trim() === ${JSON.stringify(n)}`;
const attr = (a: string) => `(el) => el.hasAttribute(${JSON.stringify(a)})`;
const go = async (page: Page, side: "you" | "loved-one", m: string, what: string, key = "Enter") => {
  await tabTo(page, side, new Function(`return ${m}`)() as (el: Element) => boolean, what);
  await page.keyboard.press(key);
};

test("keyboard only: ask, add a question, share, copy the update, and answer teach-back", async ({ page, context }) => {
  test.setTimeout(120_000);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app");
  for (const n of ["Start the demo", "Skip setup", "Use the demo note", "Skip the replay"]) await go(page, "you", named(n), n);
  await go(page, "you", "(el) => el.getAttribute('role') === 'radio' && el.innerText.includes('deltoid')", "deltoid", "Space");
  for (const n of ["Confirm: deltoid", "Skip the replay"]) await go(page, "you", named(n), n);

  // The chat: the Ask tab, a recorded question, then Add to questions.
  await go(page, "you", "(el) => el.getAttribute('role') === 'tab' && el.innerText.trim() === 'Ask'", "the Ask tab");
  await go(page, "you", "(el) => el.getAttribute('data-ask') === 'lisinopril'", "the lisinopril chip");
  await expect(you(page).locator('[data-answer="lisinopril"]')).toBeVisible();
  // Already on the list (the flag seeded it), so it says so instead of offering Add.
  await expect(you(page).locator('[data-answer="lisinopril"]')).toContainText("On your questions for the clinic");
  await go(page, "you", attr("data-more"), "More questions");
  await go(page, "you", "(el) => el.getAttribute('data-ask') === 'worse'", "the refusal chip");
  await go(page, "you", attr("data-add"), "Add to questions");
  await expect(you(page).locator('[data-answer="worse"]')).toContainText("On your questions for the clinic");

  // Through approval to sharing.
  for (const n of ["Review the translation", "Use the plainer words", "Go to approval", "Approve and share 4 cards"]) await go(page, "you", named(n), n);
  await page.getByRole("button", { name: "Skip the wait" }).press("Enter");
  await go(page, "you", attr("data-copy-update"), "Copy the message");
  await expect(you(page).getByRole("status").filter({ hasText: /Copied/ })).toBeVisible();

  // Their phone: Next, Next, then a teach-back choice, all by keyboard.
  for (let i = 0; i < 2; i++) await go(page, "loved-one", named("Tiếp"), "Tiếp");
  await go(page, "loved-one", "(el) => el.getAttribute('data-choice') === 'meals'", "a picture choice", "Space");
  await expect(them(page).getByRole("status")).toContainText("Bridge giải thích rõ rồi");
  await expect(you(page).locator('[data-teach-result="medicine"]')).toHaveText("Clear the first time.");
});
