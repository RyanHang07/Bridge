import { expect, test, type Page } from "@playwright/test";

// The landing page's phone layout (under 768 px): Menu button, text above a smaller phone, a card
// row that swipes, and a panel the page's own scroll reads through.
const SIZES = [
  { width: 390, height: 664 }, // an iPhone with its browser bar showing
  { width: 360, height: 740 },
];
test.use({ hasTouch: true, isMobile: true });

const jump = async (page: Page, y: number) => {
  await page.evaluate((to) => window.scrollTo(0, to), y);
  await page.waitForTimeout(1_500); // the scrub settles
};
const box = async (page: Page, sel: string) => (await page.locator(sel).boundingBox())!;

for (const size of SIZES) {
  test.describe(`${size.width} wide`, () => {
    test.use({ viewport: size });

    test("hero: the mark sits below the button, and nothing is wider than the screen", async ({ page }) => {
      await page.goto("/");
      await page.waitForTimeout(6_500);
      const cta = await page.getByRole("link", { name: "See how it works" }).boundingBox();
      const mark = await box(page, "[data-mark]");
      expect(mark.y).toBeGreaterThan(cta!.y + cta!.height);
      expect(mark.y + mark.height).toBeLessThan(size.height);
      expect(mark.width).toBeGreaterThan(180);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(size.width);
    });

    test("How it works: every step's text ends above the phone, and the phone fits the screen", async ({ page }) => {
      await page.goto("/");
      await page.waitForTimeout(2_500);
      for (const t of [7.2, 9.3, 11.4, 13.5, 15.8]) {
        await jump(page, t * 0.3 * size.height);
        const phone = await box(page, "[data-phone]");
        const text = await box(page, "[data-steps]");
        expect(phone.y).toBeGreaterThan(text.y + text.height);
        expect(phone.x).toBeGreaterThan(0);
        expect(phone.x + phone.width).toBeLessThan(size.width);
        expect(phone.y + phone.height).toBeLessThanOrEqual(size.height);
      }
    });

    test("cards: all six can be picked, scrolling reads to the end, and the row clears on the way out", async ({ page }) => {
      await page.goto("/");
      await page.waitForTimeout(2_500);
      const rest = await page.evaluate(() => document.querySelector("#safety")!.getBoundingClientRect().top + scrollY);
      for (const id of ["older-adults", "languages", "safety", "urgent", "case-study"]) {
        await jump(page, rest + 10);
        await page.locator(`[data-card="${id}"]`).tap();
        await page.waitForTimeout(1_200);
        const card = await box(page, `[data-card="${id}"]`);
        expect(card.x).toBeGreaterThanOrEqual(0);
        expect(card.x + card.width).toBeLessThanOrEqual(size.width);
        const body = `[data-tabpanel="${id}"] [data-panel-body]`;
        const panel = await box(page, "[data-panel-wrap]");
        const over = (await box(page, body)).height - panel.height;
        await jump(page, rest + Math.max(0, over) + 5);
        const end = await box(page, body);
        expect(end.y + end.height).toBeLessThanOrEqual(panel.y + panel.height + 1);
      }
      const cred = await page.evaluate(() => document.querySelector("[data-credibility]")!.getBoundingClientRect().top + scrollY);
      await jump(page, cred);
      const lefts = await page.locator("[data-card-item]").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().left));
      expect(Math.min(...lefts)).toBeGreaterThanOrEqual(size.width);
    });
  });
}

test.describe("menu and tap sizes", () => {
  test.use({ viewport: SIZES[0] });

  test("the Menu button opens the links, Escape closes it, and a link goes to its card", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(2_500);
    const button = page.locator("[data-menu-button]");
    const menu = page.locator("#phone-menu");
    await expect(menu).toBeHidden();
    await button.tap();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(menu.getByRole("link")).toHaveCount(4);
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(button).toBeFocused();
    await button.tap();
    await menu.getByRole("link", { name: "Safety" }).tap();
    await expect(menu).toBeHidden();
    await expect(page.locator('[data-card="safety"]')).toHaveAttribute("aria-selected", "true");
    await page.waitForTimeout(3_000);
    await expect(page.locator('[data-card="safety"]')).toBeInViewport();
  });

  test("footer links are at least 48 px tall", async ({ page }) => {
    await page.goto("/");
    const heights = await page.locator("[data-footer] a").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
    for (const h of heights) expect(h).toBeGreaterThanOrEqual(48);
  });

  test("reduced motion: the cards and their content are simply there", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.waitForTimeout(1_000);
    for (const id of ["older-adults", "case-study"]) {
      await page.locator(`[data-card="${id}"]`).tap();
      const panel = await box(page, "[data-panel-wrap]");
      const body = await box(page, `[data-tabpanel="${id}"] [data-panel-body]`);
      expect(body.y + body.height).toBeLessThanOrEqual(panel.y + panel.height + 1);
    }
  });
});
