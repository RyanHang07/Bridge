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
      for (const t of [7.2, 9.3, 11.4, 13.5, 15.6, 17.9]) {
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
      // About 26 s of this is waiting for the page to settle, so a busy computer needs more than 30 s.
      test.setTimeout(60_000);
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
    await expect(menu.getByRole("link")).toHaveCount(5);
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

  const look = (page: Page) =>
    page.evaluate(() => {
      const q = (s: string) => document.querySelector<HTMLElement>(s)!;
      const w = getComputedStyle(q("[data-menu-window]"));
      const mid = (s: string) => {
        const a = q(s).getBoundingClientRect();
        return a.top + a.height / 2;
      };
      return {
        shown: w.visibility === "visible" && w.opacity === "1",
        color: w.backgroundColor,
        scrim: getComputedStyle(q("[data-menu-scrim]")).opacity,
        // The dark logo lies exactly on the other one: it changes color and never moves.
        dark: getComputedStyle(q("[data-menu-logo]")).opacity,
        logo: Math.abs(q("[data-menu-logo]").getBoundingClientRect().top - q("[data-logo=default]").getBoundingClientRect().top),
        // How far "Close" sits from the bar's middle line.
        close: Math.abs(mid("button [data-roll=in]") - 36),
        behind: document.querySelector("main")!.hasAttribute("inert"),
        y: window.scrollY,
      };
    });

  for (const from of ["the top", "the pill"]) {
    test(`the menu grows out of ${from}, holds the page still, and a tap outside folds it`, async ({ page }) => {
      await page.goto("/");
      await page.waitForTimeout(2_500);
      if (from === "the pill") await jump(page, 1_500);
      const before = await look(page);
      expect(before.shown).toBe(false);
      await page.locator("[data-menu-button]").tap();
      await page.waitForTimeout(1_000);
      const open = await look(page);
      expect(open).toMatchObject({ shown: true, color: "rgb(255, 252, 250)", scrim: "1", behind: true, y: before.y });
      expect(open.dark).toBe("1");
      expect(open.logo).toBeLessThan(0.5);
      expect(open.close).toBeLessThan(2);
      await page.mouse.wheel(0, 600);
      await page.keyboard.press("PageDown");
      await page.waitForTimeout(400);
      expect((await look(page)).y).toBe(before.y);
      await page.touchscreen.tap(195, 600);
      await page.waitForTimeout(900);
      expect(await look(page)).toMatchObject({ shown: false, scrim: "0", behind: false, y: before.y });
      await expect(page.locator("[data-nav-pill]")).toHaveCSS("opacity", "1");
      // Two quick taps: it turns around mid-way and ends closed.
      await page.locator("[data-menu-button]").tap();
      await page.waitForTimeout(120);
      await page.locator("[data-menu-button]").tap();
      await page.waitForTimeout(1_000);
      expect(await look(page)).toMatchObject({ shown: false, scrim: "0", behind: false });
    });
  }

  test("reduced motion: the menu is simply there", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.waitForTimeout(800);
    await page.locator("[data-menu-button]").tap();
    await page.waitForTimeout(80);
    expect(await look(page)).toMatchObject({ shown: true, color: "rgb(255, 252, 250)", scrim: "1" });
    await expect(page.locator("#phone-menu").getByRole("link", { name: "Try the demo" })).toBeInViewport();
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

for (const width of [360, 409, 768, 1440]) {
  test(`loader: the mark sits in the middle of a ${width} px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    // Fonts never finish, so the loader stays up to be measured.
    await page.addInitScript(() => Object.defineProperty(document.fonts, "ready", { value: new Promise(() => {}) }));
    await page.goto("/");
    const off = await page.evaluate(() => {
      const m = document.querySelector("[data-loader-mark]")!.getBoundingClientRect();
      return [m.left + m.width / 2 - document.documentElement.clientWidth / 2, m.top + m.height / 2 - window.innerHeight / 2];
    });
    expect(Math.abs(off[0])).toBeLessThan(1);
    expect(Math.abs(off[1])).toBeLessThan(1);
  });
}
