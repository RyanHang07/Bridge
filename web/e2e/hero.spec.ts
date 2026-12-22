import { expect, test, type Page } from "@playwright/test";
import { credibility } from "../content/credibility";
import { approve, ba, upload, verify } from "../content/app";

// Hero tests for the mark scene. Run with `npm run test:e2e`.
// The product demo moved out of the hero; its Case 1 checks return with the How it works chapter.

const BIRDS = ["mom", "kevin", "dad", "ba"];

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

/** Waits for the loader to hand over (fly or fade) and get out of the way. */
async function loaded(page: Page) {
  await expect(page.locator("[data-loader]")).toBeHidden({ timeout: 8_000 });
}

/** Waits for the arrival to finish: the idle pause button only appears after it. */
async function arrived(page: Page) {
  await expect(page.locator("[data-motion-toggle]")).toBeVisible({ timeout: 10_000 });
}

/** Scrolls with the mouse wheel (Lenis listens to wheel), to a fraction of the hero's scroll. */
// The hero timeline: How it works ends at 18.3 s, the hand-off into the cards runs to 21.3 s
// (HIW_AT 6.5 + hiwLength 11.8, then HANDOFF.length 3; components/landing/hero/).
const HIW_END = 18.3 / 21.3;

async function wheelTo(page: Page, fraction: number) {
  await page.mouse.move(700, 500);
  const [y, target] = await page.evaluate((f) => {
    const hero = document.querySelector<HTMLElement>("section#top")!;
    // Overshoot the ends a little, so they are surely reached.
    const pad = f >= 1 ? 200 : f <= 0 ? -200 : 0;
    return [scrollY, Math.round((hero.offsetHeight - innerHeight) * f) + pad];
  }, fraction);
  // Lenis scrolls 0.9 px per wheel px (SmoothScroll's wheelMultiplier), so send a bit more.
  let left = (target - y) / 0.9;
  while (Math.abs(left) > 1) {
    const d = Math.sign(left) * Math.min(150, Math.abs(left));
    await page.mouse.wheel(0, d);
    left -= d;
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(1_500); // Lenis and the scrub settle
}

/** The SVG translate GSAP left on an element, in scene units. */
const offset = (page: Page, selector: string) =>
  page.locator(selector).evaluate((n) => {
    const m = (n as SVGGraphicsElement).transform.baseVal.consolidate()?.matrix;
    return m ? Math.hypot(m.e, m.f) : 0;
  });

// WCAG relative luminance and contrast ratio.
function luminance([r, g, b]: number[]) {
  const c = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a: number[], b: number[]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** The darkest background pixel behind an element, with its text hidden. */
async function darkestBackgroundBehind(page: Page, selector: string) {
  const el = page.locator(selector);
  await el.evaluate((n) => ((n as HTMLElement).style.color = "transparent"));
  const png = await el.screenshot();
  await el.evaluate((n) => ((n as HTMLElement).style.color = ""));
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let best = [255, 255, 255];
    let bestSum = 765;
    for (let i = 0; i < d.length; i += 4) {
      const sum = d[i] + d[i + 1] + d[i + 2];
      if (sum < bestSum) {
        bestSum = sum;
        best = [d[i], d[i + 1], d[i + 2]];
      }
    }
    return best;
  }, png.toString("base64"));
}

test("renders with no console errors, H1 and lockup visible", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");
  await loaded(page);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("img", { name: "Bridge" })).toBeVisible();
  await arrived(page);
  expect(errors).toEqual([]);
});

test("loader mark flies into the hero mark, then the family arrives", async ({ page }) => {
  await page.goto("/", { waitUntil: "commit" });
  // The loader shows the mark first, centred.
  await expect(page.locator("[data-loader-mark]")).toBeVisible();
  await loaded(page);
  await expect(page.locator("[data-loader-target]")).toHaveCSS("opacity", "1");
  await arrived(page);
  for (const name of BIRDS) {
    expect(await offset(page, `[data-bird-arrive="${name}"]`), `${name} has not landed`).toBeLessThan(0.5);
  }
  // Every vine stem is fully drawn.
  const drawn = await page.locator("[data-stem]").evaluateAll((els) =>
    els.every((e) => getComputedStyle(e).strokeDashoffset === "0px" || getComputedStyle(e).strokeDasharray === "none"),
  );
  expect(drawn).toBe(true);
});

test("reloading partway down: the loader fades instead of flying", async ({ page }) => {
  await page.goto("/");
  await arrived(page);
  await wheelTo(page, 0.5);
  await page.reload();
  await loaded(page);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(100);
  await expect(page.locator("[data-loader-target]")).not.toHaveCSS("opacity", "0");
});

test("idle motion has a working pause control", async ({ page }) => {
  await page.goto("/");
  await arrived(page);
  const toggle = page.locator("[data-motion-toggle]");
  await expect(toggle).toHaveText("Pause motion");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveText("Play motion");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await expect(toggle).toHaveText("Pause motion");
});

test("scrolling carries the mark onto the phone, and scrolling back restores the scene", async ({ page }) => {
  await page.goto("/");
  await arrived(page);

  await wheelTo(page, HIW_END);
  await expect(page.locator("[data-copy]")).toHaveCSS("opacity", "0");
  await expect(page.locator("[data-app-content]")).toHaveCSS("opacity", "1");
  await expect(page.locator("[data-window]")).toHaveCSS("opacity", "1");
  // The opened app shows the Case 1 flow's first screen, in the app's own words.
  const app = page.locator("[data-app-content]");
  await expect(app).toContainText(upload.title);
  await expect(app).toContainText(upload.slot);
  for (const name of BIRDS) {
    expect(await offset(page, `[data-bird-scroll="${name}"]`), `${name} did not fly off`).toBeGreaterThan(100);
  }

  await wheelTo(page, 0);
  await expect(page.locator("[data-copy]")).toHaveCSS("opacity", "1");
  await expect(page.locator("[data-vines-scroll]")).toHaveCSS("opacity", "1");
  for (const name of BIRDS) {
    // The birds fly home on their own timing, so give them a moment to land.
    await expect.poll(() => offset(page, `[data-bird-scroll="${name}"]`), { message: `${name} did not come back`, timeout: 5_000 }).toBeLessThan(1);
  }
});

/** Clay pixels left in the dither canvas. */
const clayPixels = (page: Page) =>
  page.locator("[data-dither]").evaluate((c) => {
    const canvas = c as HTMLCanvasElement;
    const d = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 1] < 240) n++;
    return n;
  });

test("the dither flickers away as the scene clears, and comes back on the way up", async ({ page }) => {
  await page.goto("/");
  await arrived(page);
  const full = await clayPixels(page);
  expect(full).toBeGreaterThan(1000);
  await wheelTo(page, 0.08);
  const part = await clayPixels(page);
  expect(part).toBeLessThan(full);
  await wheelTo(page, 0.3);
  expect(await clayPixels(page)).toBe(0);
  await wheelTo(page, 0);
  expect(await clayPixels(page)).toBe(full);
});

test("How it works: See how it works lands on step 1, and the windows carry the phone to Bà's card", async ({ page }) => {
  await page.goto("/");
  await arrived(page);
  await page.getByRole("link", { name: "See how it works" }).click();
  await page.waitForTimeout(2_500);
  await expect(page.locator("[data-hiw]")).toHaveCSS("opacity", "1");
  await expect(page.locator('[data-step="0"]')).toBeInViewport();
  await expect(page.locator("[data-app-content]")).toHaveCSS("opacity", "1");
  await expect(page.locator('[data-ly="1"]')).toHaveCSS("visibility", "hidden");

  await wheelTo(page, HIW_END);
  // Only Bà's screen is left on the phone, and it carries the translation label in Vietnamese.
  await expect(page.locator('[data-ly="5"]')).toHaveCSS("visibility", "visible");
  await expect(page.locator('[data-ly="5"]')).toContainText(ba.vi.translated);
  for (const n of ["1", "2", "3", "4"]) await expect(page.locator(`[data-ly="${n}"]`)).toHaveCSS("visibility", "hidden");
  const lastLine = page.locator('[data-step="5"] [data-line]').last();
  expect(await lastLine.evaluate((n) => n.getBoundingClientRect().top - n.parentElement!.getBoundingClientRect().top)).toBeLessThan(1);
  // Screen readers get every step as a plain list.
  await expect(page.locator("[data-hiw] ol li")).toHaveCount(6);
});

test("nav turns clay on scroll, tucks away when idle, and is transparent only at the top", async ({ page }) => {
  await page.goto("/");
  await arrived(page);
  const header = page.locator("header");
  await expect(header).toHaveAttribute("data-solid", "false");

  await wheelTo(page, 0.06);
  await expect(header).toHaveAttribute("data-solid", "true");
  await expect(page.locator("[data-nav-link]").first()).toHaveCSS("color", "rgb(255, 252, 250)");
  await page.waitForTimeout(3_200); // idle past 2.5 s
  expect((await header.boundingBox())!.y).toBeLessThan(-40);

  await page.mouse.wheel(0, 60);
  await page.waitForTimeout(600);
  expect((await header.boundingBox())!.y).toBe(0);

  await wheelTo(page, 0);
  await expect(header).toHaveAttribute("data-solid", "false");
});

test("reduced motion: no flight, no idle, the rest frame is there", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await loaded(page);
  await expect(page.locator("#hero-title")).toBeVisible();
  await expect(page.locator("[data-motion-toggle]")).toBeHidden();
  for (const name of BIRDS) {
    expect(await offset(page, `[data-bird-arrive="${name}"]`)).toBeLessThan(0.5);
  }
});

test("hero text contrast is at least 7:1 on the dither background", async ({ page }) => {
  await page.goto("/");
  await arrived(page);
  for (const [selector, ink] of [
    ["#hero-title", "#292526"],
    ["#hero-title + p", "#4B4344"],
  ]) {
    const bgPixel = await darkestBackgroundBehind(page, selector);
    const ratio = contrast(hex(ink), bgPixel);
    expect(ratio, `${selector}: ${ratio.toFixed(2)}:1 against rgb(${bgPixel})`).toBeGreaterThanOrEqual(7);
  }
});

test("keyboard: Tab reaches the nav links, the CTA and the motion toggle, each with a focus ring", async ({ page }) => {
  await page.goto("/");
  await arrived(page);
  const expected = ["Bridge", "How it works", "For older adults", "Safety", "Case study", "Try the demo", "Try the demo", "See how it works", "Pause motion"];
  for (const name of expected) {
    await page.keyboard.press("Tab");
    const focused = page.locator(":focus");
    await expect(focused).toHaveAccessibleName(name);
    const ring = await focused.evaluate((n) => getComputedStyle(n).boxShadow);
    expect(ring, `${name} has no focus ring`).not.toBe("none");
  }
});

for (const width of [1024, 1280, 1600]) {
  test(`no layout break at ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await arrived(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const mark = (await page.locator("[data-mark-wrap]").boundingBox())!;
    for (const sel of ["#hero-title", "#hero-title + p", "section#top a[href='#how-it-works']"]) {
      const box = (await page.locator(sel).boundingBox())!;
      expect(box.x + box.width, `${sel} runs into the mark`).toBeLessThanOrEqual(mark.x);
    }
    expect(mark.x + mark.width).toBeLessThanOrEqual(width);
    // The mark's centre lines up with the copy's centre.
    const copy = (await page.locator("[data-copy]").boundingBox())!;
    expect(Math.abs(copy.y + copy.height / 2 - (mark.y + mark.height / 2))).toBeLessThanOrEqual(2);
  });
}

test("How it works: the phone shows the app's own screens, as pictures, with nothing cut off", async ({ page }) => {
  await page.goto("/");
  await arrived(page);
  // Pictures of buttons only: nothing inside the decorative phone can take focus.
  await expect(page.locator("[data-phone-box]").locator("a, button, input, [tabindex]")).toHaveCount(0);
  await wheelTo(page, 13.6 / 21.3);
  const check = page.locator('[data-ly="3"]');
  await expect(check).toHaveCSS("visibility", "visible");
  await expect(check).toContainText(verify.title);
  await expect(page.locator("[data-plainer]")).toHaveCSS("opacity", "1");
  await wheelTo(page, 15.6 / 21.3);
  await expect(page.locator("[data-undo]")).toContainText(approve.undoTitle);
  await expect(page.locator("[data-undo-count]")).toHaveText(/^[4-9]$/);
  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 664 }]) {
    await page.setViewportSize(size);
    const over = await page.locator("[data-ly], [data-undo]").evaluateAll((els) =>
      els.flatMap((el) => {
        const end = el.getBoundingClientRect().bottom;
        // The summary runs under its button on purpose, as in the app.
        return [...el.children].filter((c) => !c.matches('[data-undo], [data-ly="2"] > *') && c.getBoundingClientRect().bottom > end - 8).map((c) => c.textContent);
      }),
    );
    expect(over, `${size.width} wide`).toEqual([]);
  }
});

// ---------- Card row ----------

test("hand-off: the last window expands over the snow, the phone drops, the cards slide in and the content rises", async ({ page }) => {
  await page.goto("/");
  await arrived(page);
  const first = page.locator('[data-card="readers"]');
  const panel = page.locator("#card-panel-readers");
  await wheelTo(page, HIW_END - 0.01);
  // Before: the snow is whole, Bà's screen is on the phone, the card train waits off the left
  // edge and the content panel waits below the screen.
  expect(await page.locator("[data-snow]").evaluate((n) => (n as HTMLElement).style.clipPath)).toBe("");
  await expect(page.locator('[data-ly="5"]')).toHaveCSS("visibility", "visible");
  const rights = await page.locator("[data-card-item]").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().right));
  expect(Math.max(...rights)).toBeLessThanOrEqual(0);
  expect((await panel.boundingBox())!.y).toBeGreaterThan(890);

  await wheelTo(page, 1);
  // After: the snow is open, the phone is gone, the row is along the top and the first card's
  // content is up.
  expect(await page.locator("[data-snow]").evaluate((n) => (n as HTMLElement).style.clipPath)).toContain("path(evenodd");
  expect(await page.locator("[data-phone]").evaluate((n) => n.getBoundingClientRect().top)).toBeGreaterThan(900);
  await expect(first).toBeInViewport();
  expect((await first.boundingBox())!.y).toBeLessThan(160);
  await expect(first).toHaveAttribute("aria-selected", "true");
  await expect(panel.getByRole("heading", { name: "One visit, three readers" })).toBeInViewport();

  // Back up: the snow closes again.
  await wheelTo(page, HIW_END - 0.01);
  expect(await page.locator("[data-snow]").evaluate((n) => (n as HTMLElement).style.clipPath)).toBe("");
});

test("cards: picking a card shows its content; arrow keys move between cards; the page carries on", async ({ page }) => {
  await page.goto("/");
  await arrived(page);
  await wheelTo(page, 1);
  const older = page.locator('[data-card="older-adults"]');
  await older.click();
  await expect(older).toHaveAttribute("aria-selected", "true");
  await expect(page.locator('[data-card="readers"]')).toHaveAttribute("aria-selected", "false");
  const panel = page.locator("#card-panel-older-adults");
  await expect(panel).toBeVisible();
  await expect(page.locator("#card-panel-readers")).toBeHidden();
  await expect(panel.getByRole("button", { name: "Play the Vietnamese audio for this card" })).toBeVisible();
  // The picked card's dither has cleared; the others are still under it.
  await page.waitForTimeout(900);
  const veil = (id: string) =>
    page.locator(`[data-card="${id}"] [data-card-dither]`).evaluate((c) => {
      const cv = c as HTMLCanvasElement;
      const d = cv.getContext("2d")!.getImageData(0, 0, cv.width, cv.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
      return n;
    });
  expect(await veil("older-adults")).toBe(0);
  expect(await veil("readers")).toBeGreaterThan(100);

  await older.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator('[data-card="languages"]')).toBeFocused();
  await expect(page.locator('[data-card="languages"]')).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("End");
  await expect(page.locator('[data-card="case-study"]')).toHaveAttribute("aria-selected", "true");

  // Leaving: the content goes, the snow covers the page, the cards slide off to the right; then
  // the credibility section comes in.
  await page.mouse.move(700, 160);
  for (let i = 0; i < 15; i++) await page.mouse.wheel(0, 150);
  await page.waitForTimeout(1_500);
  await expect(page.locator("[data-snow-cover]")).toHaveCSS("visibility", "visible");
  expect((await page.locator('[data-card="readers"]').boundingBox())!.x).toBeGreaterThan(1440);
  // The page has carried on past the supporters by now; wheel back up to them (a direct
  // scrollIntoView is undone by Lenis, which keeps its own scroll target).
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -150);
  await page.waitForTimeout(1_500);
  await expect(page.locator("[data-supporters]")).toBeInViewport();
  await expect(page.locator("[data-supporters]")).toHaveCSS("opacity", "1");
});

test("cards: nav anchors land on the section with their card picked", async ({ page }) => {
  await page.goto("/");
  await arrived(page);
  const main = page.getByRole("navigation", { name: "Main" });
  await main.getByRole("link", { name: "Safety" }).click();
  await page.waitForTimeout(2_500);
  await expect(page.locator('[data-card="safety"]')).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#card-panel-safety")).toBeInViewport({ ratio: 0.5 });
  await main.getByRole("link", { name: "Case study" }).click();
  await page.waitForTimeout(1_500);
  const panel = page.locator("#card-panel-case-study");
  await expect(panel).toBeInViewport({ ratio: 0.5 });
  // The bake-off's own results.
  for (const n of ["50/50", "49/50", "28/28", "27/28"]) await expect(panel).toContainText(n);
});

test("cards, reduced motion: no arrival, the row and the content are just there", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await loaded(page);
  await page.locator('[data-card="languages"]').scrollIntoViewIfNeeded();
  await page.locator('[data-card="languages"]').click();
  await expect(page.locator("#card-panel-languages")).toBeVisible();
  await page.getByRole("button", { name: "Español" }).click();
  await expect(page.locator("#card-panel-languages")).toContainText("con la cena");
});

// ---------- Credibility ----------

test("credibility: the fictional supporters are labelled, and every research card links to its real source", async ({ page }) => {
  await page.goto("/");
  await arrived(page);
  const section = page.locator("[data-credibility]");
  await section.scrollIntoViewIfNeeded();
  await expect(page.locator("[data-disclaimer]")).toHaveText(credibility.supporters.disclaimer);
  await expect(page.locator("[data-supporters] li")).toHaveCount(credibility.supporters.orgs.length);
  const links = section.locator("[data-research] a");
  await expect(links).toHaveCount(6);
  for (const it of credibility.research.items) {
    const a = section.getByRole("link", { name: new RegExp(it.source) });
    await expect(a).toHaveAttribute("href", it.href);
    await expect(a).toHaveAttribute("target", "_blank");
    await expect(a).toHaveAttribute("rel", /noopener/);
  }
});

// ---------- Footer ----------

for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 664 }]) {
  test(`cards: a link straight to one lands on it and picks it, and a reload keeps your place (${size.width} wide)`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto("/#safety");
    const top = () => page.locator("[data-cards-stage]").evaluate((e) => Math.abs(Math.round(e.getBoundingClientRect().top)));
    await expect(page.locator('[data-card="safety"]')).toHaveAttribute("aria-selected", "true");
    await page.waitForTimeout(2500); // the loader, then any late refresh
    expect(await top()).toBeLessThan(4);
    await expect(page.locator('[data-card="safety"]')).toBeInViewport();
    const y = await page.evaluate(() => window.scrollY);
    await page.reload();
    await page.waitForTimeout(2500);
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - y)).toBeLessThan(4);
  });
}

/** Counts canvas pixels in the mark's Clay and in the field's light tint. */
async function footerInk(page: import("@playwright/test").Page) {
  return page.evaluate(async () => {
    // The footer draws with WebGL: copy its last frame through an image to read the pixels.
    const c = document.querySelector<HTMLCanvasElement>("[data-footer-dither]")!;
    const img = new Image();
    img.src = c.toDataURL();
    await img.decode();
    const o = document.createElement("canvas");
    o.width = c.width;
    o.height = c.height;
    const x = o.getContext("2d")!;
    x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let clay = 0;
    let light = 0;
    let ring = 0; // the deeper tint a ripple gives the dots it passes
    for (let i = 0; i < d.length; i += 4) {
      if (Math.abs(d[i] - 120) < 3 && Math.abs(d[i + 1] - 67) < 3) clay++;
      else if (Math.abs(d[i] - 234) < 3 && Math.abs(d[i + 1] - 211) < 3) light++;
      else if (Math.abs(d[i] - 198) < 3 && Math.abs(d[i + 1] - 156) < 3) ring++;
    }
    return { clay, light, ring };
  });
}

test("footer: the dithered lockup dots in on scroll, and only a moving cursor leaves a wake", async ({ page }) => {
  await page.goto("/");
  await arrived(page);
  // Wheel down to the end of the page (Lenis owns the scroll).
  await page.mouse.move(700, 450);
  for (let i = 0; i < 160; i++) await page.mouse.wheel(0, 400);
  await page.waitForTimeout(2_000);
  await expect(page.locator("[data-footer]")).toBeInViewport();
  const before = await footerInk(page);
  expect(before.clay).toBeGreaterThan(500);
  expect(before.light).toBeGreaterThan(1000);
  expect(before.ring).toBe(0); // scrolling under a still cursor makes no ripple
  const box = (await page.locator("[data-footer-dither]").boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.75);
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.75, { steps: 25 });
  await page.waitForTimeout(150);
  const after = await footerInk(page);
  expect(after.ring).toBeGreaterThan(50);
  expect(after.clay).toBe(before.clay); // the mark itself never moves or changes
  await page.waitForTimeout(2_000);
  expect((await footerInk(page)).ring).toBe(0); // and the wake fades out

  // The footer's links: two columns; a section link picks its card on the way up.
  await expect(page.locator("[data-footer] nav")).toHaveCount(2);
  await expect(page.locator('[data-footer] a[href^="http"]')).toHaveAttribute("rel", /noopener/);
  await page.getByRole("navigation", { name: "Bridge" }).getByRole("link", { name: "For older adults" }).click();
  await page.waitForTimeout(2_500);
  await expect(page.locator('[data-card="older-adults"]')).toHaveAttribute("aria-selected", "true");
});

test("footer, reduced motion: the mark is simply there, with no dotting in", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator("[data-footer]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  expect((await footerInk(page)).clay).toBeGreaterThan(500);
});

