import { expect, test, type Page } from "@playwright/test";

// The page transition: clay dithers in on a slant, the mark holds, the next page dithers out.
const wipe = (p: Page) => p.locator("[data-page-wipe]");

/** Share of the window covered in clay, from the wipe's own pixels. */
const covered = (p: Page) =>
  p.evaluate(() => {
    const el = document.querySelector<HTMLElement>("[data-page-wipe]")!;
    if (el.style.display === "none") return 0;
    const c = el.querySelector("canvas")!;
    const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let on = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i]) on++;
    return on / (d.length / 4);
  });

test("a link between pages wipes across, changes the page under full cover, then clears", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/app");
  await page.evaluate(() => {
    const el = document.querySelector<HTMLElement>("[data-page-wipe]")!;
    const w = window as unknown as { log: { t: number; on: boolean }[]; loads: number };
    w.log = [];
    w.loads = 1; // gone if the page reloads
    new MutationObserver(() => w.log.push({ t: performance.now(), on: el.style.display !== "none" })).observe(el, { attributes: true, attributeFilter: ["style"] });
  });
  await page.locator('a[href="/app/own"]').first().click({ noWaitAfter: true });
  await page.waitForURL("**/app/own");
  expect(await covered(page)).toBe(1);
  await expect(wipe(page)).toBeHidden();
  await expect(page.getByRole("heading", { name: "Add your AI keys" })).toBeVisible();
  const { log, loads } = await page.evaluate(() => {
    const w = window as unknown as { log: { t: number; on: boolean }[]; loads: number };
    return { log: w.log, loads: w.loads };
  });
  expect(loads).toBe(1);
  const on = log.find((x) => x.on)!.t;
  const off = log.findLast((x) => !x.on)!.t;
  expect(off - on).toBeGreaterThan(1400); // cover, the minimum hold, reveal
  expect(off - on).toBeLessThan(5000);
  expect(errors).toEqual([]);
});

test("reduced motion: the page just changes", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/app");
  await page.evaluate(() => {
    const el = document.querySelector<HTMLElement>("[data-page-wipe]")!;
    new MutationObserver(() => ((window as unknown as { shown: boolean }).shown = true)).observe(el, { attributes: true });
  });
  await page.locator('a[href="/app/own"]').first().click();
  await expect(page.getByRole("heading", { name: "Add your AI keys" })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { shown?: boolean }).shown)).toBeUndefined();
});

test("References goes back to its section, with the heading on screen", async ({ page }) => {
  await page.goto("/references");
  await page.getByRole("link", { name: /Back to Bridge/ }).click();
  await page.waitForURL("**/#research-title");
  await expect(wipe(page)).toBeHidden();
  const title = page.locator("#research-title");
  await expect.poll(async () => (await title.boundingBox())!.y).toBeGreaterThan(40);
  expect((await title.boundingBox())!.y).toBeLessThan(300);
});

test("landing to demo to landing on a phone: no loader twice, nothing wider than the screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/app");
  await page.getByRole("link", { name: "Back to site" }).click();
  await page.waitForURL((u) => u.pathname === "/");
  await expect(wipe(page)).toBeHidden();
  await expect(page.locator("[data-loader]")).toBeHidden();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
