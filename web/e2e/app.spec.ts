import { expect, test, type Page } from "@playwright/test";

// The demo (/app): your side and your loved one's phone, the gates between them, and the walkthrough.
const sw = (page: Page, group: string, option: string) => page.getByRole("group", { name: group }).getByRole("radio", { name: option, exact: true });
const flip = (page: Page, group: string, option: string) => sw(page, group, option).check({ force: true });
const you = (page: Page) => page.locator('[data-side="you"]');
const them = (page: Page) => page.locator('[data-side="loved-one"]');
const press = (page: Page, name: string | RegExp) => you(page).getByRole("button", { name }).click();
const LANGS = ["Tiếng Việt", "Español"] as const;

/** Serious accessibility problems on the page as it stands (the same engine Lighthouse uses). */
async function axe(page: Page) {
  await page.waitForTimeout(300); // let a colour change finish fading
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  return page.evaluate(async () => {
    const { axe } = window as unknown as { axe: { run: (d: Document) => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } };
    return (await axe.run(document)).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 160)).join(" | ")}`);
  });
}

async function noDialing(page: Page) {
  await expect(page.locator('a[href^="tel:"], a[href^="sms:"]')).toHaveCount(0);
}

/** From the first screen to the results, by hand. */
async function toResults(page: Page) {
  await press(page, "Start the demo");
  await press(page, "Skip setup");
  await press(page, "Use the demo note");
  await press(page, "Skip the replay");
  await you(page).getByRole("radio", { name: "deltoid" }).click();
  await press(page, "Confirm: deltoid");
  await press(page, "Skip the replay");
  await expect(you(page).getByRole("heading", { name: "Today's visit, in plain words" })).toBeVisible();
}

for (const device of ["Desktop", "Phone"]) {
  for (const lang of LANGS) {
    test(`${device}, ${lang}: the note goes from your side to their phone`, async ({ page }) => {
      test.setTimeout(90_000);
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      const vi = lang === "Tiếng Việt";
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/app");
      await flip(page, "Your device", device);
      await flip(page, "Their language", lang);
      await expect(you(page).locator("[data-frame]")).toHaveAttribute("data-frame", device.toLowerCase());
      await expect(them(page).locator("[data-frame]")).toHaveAttribute("data-frame", "phone");
      // Onboarding comes first: their phone is set up by a helper.
      await expect(them(page)).toContainText("Choose a language");
      expect(await axe(page)).toEqual([]);

      await toResults(page);
      await expect(them(page)).toContainText("Nothing here yet");
      // The case 1 answer key: numbers, and lisinopril only ever as something to check.
      await expect(you(page)).toContainText("500 mg twice a day with meals (breakfast and dinner)");
      await expect(you(page)).toContainText("8.4");
      await expect(you(page)).toContainText("7.6");
      await expect(you(page)).not.toContainText("Bà");
      // Phones: the flags sit under the summary, then Summary/Cards/Note/Ask. Desktop: the flags and
      // cards share the Before sharing tab.
      if (device === "Phone") await expect(you(page).getByText(/^Lisinopril 10 mg is/).first()).toBeVisible();
      await you(page).getByRole("tab", { name: /^(Cards|Before sharing)$/ }).click();
      if (device === "Desktop") await expect(you(page).getByText(/^Lisinopril 10 mg is/).first()).toBeVisible();
      await expect(you(page).getByRole("article")).toHaveCount(2);
      await expect(you(page).getByRole("article").filter({ hasText: /lisinopril/i })).toHaveCount(0);
      await expect(you(page).getByRole("article").filter({ hasText: "Amlodipine" })).toContainText("Time not set");
      await you(page).getByRole("button", { name: "Call 911" }).click();
      await expect(you(page).getByText("Demo: this would open your phone to call 911")).toBeVisible();
      expect(await axe(page)).toEqual([]);
      await noDialing(page);

      await press(page, "Review the translation");
      await expect(you(page)).toContainText(vi ? "1 tablet (500 mg), morning and evening with meals" : "500 mg, with breakfast and with dinner");
      if (vi) {
        await expect(you(page)).toContainText("Flagged by hand for this demo");
        // The pinned button takes you to the choice; it never moves on without one.
        await press(page, "Pick the words first");
        await expect(you(page).getByRole("button", { name: "Use the plainer words" })).toBeFocused();
        await expect(you(page).getByRole("button", { name: "Use the plainer words" })).toBeInViewport({ ratio: 1 });
        await press(page, "Use the plainer words");
      }
      expect(await axe(page)).toEqual([]);
      // You can hear the clip they'll hear, in the words you picked.
      await press(page, "Hear the card");
      await expect.poll(() => page.evaluate(() => [...document.querySelectorAll("audio")].filter((a) => !a.paused).map((a) => new URL(a.src).pathname))).toEqual([`/audio/${vi ? "vi" : "es"}-metformin.mp3`]);
      await press(page, "Pause");
      await press(page, "Go to approval");
      await expect(you(page)).toContainText("Amlodipine 5 mg · Time not set");
      await expect(them(page)).toContainText("Nothing here yet");
      expect(await axe(page)).toEqual([]);

      // Undo really stops it.
      await press(page, "Approve and share 4 cards");
      await expect(them(page)).toContainText("can still undo");
      await expect(you(page).getByRole("button", { name: "Undo" })).toBeInViewport({ ratio: 1 });
      await press(page, "Undo");
      await page.waitForTimeout(500);
      await expect(them(page)).toContainText("Nothing here yet");
      await press(page, "Approve and share 4 cards");
      await page.waitForTimeout(8_000);
      await expect(them(page)).toContainText("can still undo");
      await expect(them(page).getByText(vi ? "Bà Lan ơi," : "Doña Lan,")).toBeVisible({ timeout: 5_000 });

      // Their screens: one button on hello, 64 px, never Sora, always the AI translation line.
      const label = vi ? "Bản dịch AI, chưa có người phiên dịch xem lại." : "Traducción por IA, no revisada por un traductor.";
      const next = them(page).getByRole("button", { name: vi ? "Tiếp" : "Siguiente" });
      await expect(them(page).getByRole("button")).toHaveCount(1);
      await page.waitForTimeout(2_000);
      for (let i = 0; i < 4; i++) {
        await expect(them(page).getByText(label)).toBeVisible();
        const boxes = await them(page).getByRole("button").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
        for (const h of boxes) expect(h).toBeGreaterThanOrEqual(64);
        const fonts = await them(page).locator("[data-screen] *").evaluateAll((els) => els.map((e) => getComputedStyle(e).fontFamily.split(",")[0]));
        expect(fonts.filter((f) => /sora/i.test(f))).toEqual([]);
        await expect(them(page)).not.toContainText(/amlodipin|lisinopril/i);
        expect(await axe(page)).toEqual([]);
        if (i === 1) await expect(them(page)).toContainText(vi ? "1 viên (500 mg), sáng và tối cùng bữa ăn" : "500 mg, con el desayuno y con la cena");
        if (i === 2) {
          // The 911 card: one action, and the talking mark is nowhere near it.
          await expect(them(page).getByRole("button", { name: "911" })).toHaveCount(1);
          await expect(them(page).getByRole("img", { name: "Bridge" })).toHaveCount(0);
        }
        if (i > 0) {
          // Each card has its own clip: it loads, plays, and is 20 seconds or less.
          await expect(them(page).locator("audio")).toHaveAttribute("src", `/audio/${vi ? "vi" : "es"}-${["", "metformin", "important", "flu"][i]}.mp3`);
          await them(page).getByRole("button", { name: vi ? "Nghe" : "Escuchar" }).click();
          await expect(them(page).getByRole("button", { name: vi ? "Dừng" : "Pausa" })).toBeVisible();
          // The clip loads on tap (preload none), so its length is NaN until the file's header arrives.
          const length = () => them(page).locator("audio").evaluate((a: HTMLAudioElement) => a.duration);
          await expect.poll(length).toBeGreaterThan(3);
          const seconds = await length();
          expect(seconds).toBeLessThanOrEqual(20);
          await them(page).getByRole("button", { name: vi ? "Dừng" : "Pausa" }).click();
        }
        if (i < 3) await next.click();
        // After Medicines and after Warnings, a teach-back check (e2e/teachback.spec.ts): move on.
        if (i === 1 || i === 2) {
          await expect(them(page).locator("[data-teach]")).toBeVisible();
          await next.click();
        }
      }
      await noDialing(page);
      expect(errors).toEqual([]);
    });
  }
}

test("the word check blocks the run until the word is confirmed", async ({ page }) => {
  await page.goto("/app");
  await press(page, "Start the demo");
  await press(page, "Skip setup");
  await press(page, "Use the demo note");
  await press(page, "Next step");
  await expect(you(page)).toContainText("1 word needs you");
  await expect(you(page).getByRole("button", { name: /skip/i })).toHaveCount(0);
  await press(page, "Check the word");
  await expect(you(page)).toContainText("From note, line 17");
  await expect(you(page).getByRole("button", { name: "Pick a word to continue" })).toBeDisabled();
  await you(page).getByRole("radio", { name: "dental" }).click();
  await expect(you(page).getByRole("button", { name: "Confirm: dental" })).toBeDisabled();
  await you(page).getByRole("radio", { name: "deltoid" }).click();
  await press(page, "Confirm: deltoid");
  for (const b of ["Next step", "Next step", "See the result"]) await press(page, b);
  await expect(you(page).getByRole("heading", { name: "Today's visit, in plain words" })).toBeVisible();
});

test("sources light their lines, and lines light their sentences", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app");
  await flip(page, "Your device", "Phone");
  await toResults(page);
  await you(page).getByRole("button", { name: /From note, lines 11 to 12/ }).click();
  await expect(you(page).getByRole("tab", { name: "Note" })).toHaveAttribute("aria-selected", "true");
  for (const n of [11, 12]) await expect(you(page).locator(`[data-line="${n}"]`)).toHaveAttribute("aria-pressed", "true");
  await expect(you(page).locator('[data-line="10"]')).toHaveAttribute("aria-pressed", "false");
  await you(page).locator('[data-line="7"]').click();
  await expect(you(page).getByRole("tab", { name: "Summary" })).toHaveAttribute("aria-selected", "true");
  await expect(you(page).locator('button[aria-pressed="true"]')).toHaveText("[7]");
  // Long note lines wrap inside the note's own scroll area.
  await you(page).getByRole("tab", { name: "Note" }).click();
  const over = await you(page).getByRole("group", { name: "The note" }).evaluate((e) => [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]);
  expect(over[0]).toBeLessThanOrEqual(0);
  expect(over[1]).toBeGreaterThan(0);
});

test("a missing part of the page: retake, or continue with those lines marked not read", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app");
  await press(page, "Start the demo");
  await press(page, "Skip setup");
  await press(page, "Try a photo with a part missing");
  await press(page, "Retake the photo");
  await press(page, "Try a photo with a part missing");
  await press(page, "Continue with what's readable");
  await press(page, "Skip the replay"); // line 17 isn't in the photo, so there's no word to check
  await expect(you(page)).toContainText("Not read. That part of the page is missing from the photo.");
  await expect(you(page)).not.toContainText(/flu vaccine|deltoid|BMP/i);
  for (const n of [17, 18, 19]) await expect(you(page).locator(`[data-line="${n}"]`)).toContainText("Not read");
  await press(page, "Review the translation");
  await press(page, "Use the plainer words");
  await press(page, "Go to approval");
  await expect(you(page)).not.toContainText("Flu shot");
  await expect(you(page).getByRole("button", { name: "Approve and share 3 cards" })).toBeVisible();
});

test("the walkthrough plays the whole trip, waits for the undo, and a real tap takes over", async ({ page }) => {
  test.setTimeout(220_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app");
  await page.getByRole("button", { name: "Watch it end to end" }).click();
  await expect(you(page).getByRole("heading", { name: "Add the visit note" })).toBeVisible({ timeout: 25_000 });
  await you(page).getByRole("heading", { name: "Add the visit note" }).click();
  await expect(page.getByRole("button", { name: "Keep watching" })).toBeVisible();
  await page.waitForTimeout(4_000);
  await expect(you(page).getByRole("heading", { name: "Add the visit note" })).toBeVisible();
  await page.getByRole("button", { name: "Keep watching" }).click();
  await expect(you(page).getByRole("timer")).toBeVisible({ timeout: 80_000 });
  await expect(them(page)).toContainText("can still undo");
  // Their side includes both teach-back checks, and it waits for each clip to finish.
  await expect(page.getByText("That's the whole trip, from your photo to their screen.")).toBeVisible({ timeout: 120_000 });
  await expect(you(page).locator('[data-teach-result="medicine"]')).toHaveText("Clear the first time.");
  await expect(you(page).locator('[data-teach-result="warning"]')).toHaveText("Bridge said it another way, then it was clear.");
  await expect(page.getByText("this would open your phone")).toHaveCount(0); // it never taps 911
  await page.getByRole("button", { name: "Start over" }).click();
  await expect(you(page).getByRole("button", { name: "Start the demo" })).toBeVisible();
  await expect(them(page)).toContainText("Choose a language");
});

test("reduced motion: Next tap steps through with no moving dot", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app");
  const next = page.getByRole("button", { name: "Next tap" });
  // Start, their phone's Done, the code, Connect, then the note.
  for (const [taps, heading] of [[1, "Connect to your loved one's phone"], [4, "Add the visit note"], [1, "Reading the visit note"]] as const) {
    for (let i = 0; i < taps; i++) await next.click();
    await expect(you(page).getByRole("heading", { name: heading })).toBeVisible();
    await expect(page.locator("[data-touch-dot]")).toHaveCSS("opacity", "0");
  }
});

test("walkthrough controls: Start over on the left, Back undoes a step, fast clicks never fling the dot, and speed cycles", async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app");
  const bar = page.locator('section[aria-label="Walkthrough"]');
  const back = bar.getByRole("button", { name: "Previous step" });
  const next = bar.getByRole("button", { name: "Next tap" });
  await expect(back).toBeDisabled();

  // Record every place the dot is drawn while it shows.
  await page.evaluate(() => {
    const w = window as unknown as { dots: number[][] };
    w.dots = [];
    const tick = () => {
      const d = document.querySelector<HTMLElement>("[data-touch-dot]");
      if (d && Number(getComputedStyle(d).opacity) > 0.05) {
        const r = d.getBoundingClientRect();
        w.dots.push([r.left + r.width / 2, r.top + r.height / 2]);
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
  // Spam Next: each tap finishes before the next is taken, and the dot never goes to the corner.
  for (let i = 0; i < 12; i++) await next.click({ delay: 0, noWaitAfter: true }).catch(() => {});
  await page.waitForTimeout(6000);
  const dots = await page.evaluate(() => (window as unknown as { dots: number[][] }).dots);
  for (const [x, y] of dots) expect(x > 40 || y > 40, `dot at ${x},${y}`).toBe(true);
  // Then step on, one tap at a time, to the note screen.
  const note = you(page).getByRole("heading", { name: "Add the visit note" });
  for (let i = 0; i < 10 && !(await note.isVisible()); i++) {
    await next.click();
    await page.waitForTimeout(1600);
  }
  await expect(note).toBeVisible();

  // Start over sits left of Back, Back left of play, play left of Next.
  const xs = await Promise.all(["Start over", "Previous step", /Keep watching|Watch it end to end/, "Next tap"].map(async (n) => (await bar.getByRole("button", { name: n }).boundingBox())!.x));
  expect([...xs].sort((a, b) => a - b)).toEqual(xs);

  // Back returns to where the screen began, then to the screen before.
  const heading = async () => (await you(page).getByRole("heading").first().innerText()).trim();
  const here = await heading();
  await back.click();
  await expect(back).toBeEnabled();
  await back.click();
  await expect.poll(heading).not.toBe(here);
  await next.click();
  await page.waitForTimeout(1500);

  // Speed: 1x, 1.5x, 2x, then back to 1x.
  const speed = bar.getByRole("button", { name: /^Speed/ });
  for (const r of ["1x", "1.5x", "2x", "1x"]) {
    await expect(speed).toHaveText(r);
    await speed.click();
  }
});

test("the switches are remembered after a reload", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app");
  await flip(page, "Your device", "Phone");
  await flip(page, "Their language", "Español");
  await page.reload();
  await expect(sw(page, "Your device", "Phone")).toBeChecked();
  await expect(sw(page, "Their language", "Español")).toBeChecked();
});

test("keyboard only: switches, then the whole way to approval without losing focus", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app");
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toHaveAccessibleName("Back to site");
  for (const [group, next] of [["Your device", "Phone"], ["Their language", "Español"]]) {
    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowRight");
    await expect(sw(page, group, next)).toBeFocused();
    await expect(sw(page, group, next)).toBeChecked();
  }
  const tabTo = async (name: string) => {
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press("Tab");
      const hit = await page.evaluate((n) => (document.activeElement as HTMLElement)?.innerText?.trim() === n && !!document.activeElement?.closest('[data-side="you"]'), name);
      if (hit) return page.keyboard.press("Enter");
    }
    throw new Error(`Tab never reached ${name}`);
  };
  for (const name of ["Start the demo", "Skip setup", "Use the demo note", "Next step", "Check the word", "deltoid", "Confirm: deltoid", "Skip the replay", "Review the translation", "Go to approval", "Approve and share 4 cards", "Undo"]) {
    await tabTo(name);
    const inside = await page.evaluate(() => !!document.activeElement?.closest('[data-side="you"]'));
    expect(inside, `focus left the screen after ${name}`).toBe(true);
  }
});

test("Try the demo opens the app, and Back to site brings the landing page back", async ({ page }) => {
  await page.goto("/");
  await page.waitForTimeout(6_500);
  await page.locator("[data-copy]").getByRole("link", { name: "Try the demo" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await page.getByRole("link", { name: "Back to site" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("#hero-title")).toBeVisible();
  await expect(page.locator("[data-loader]")).toBeHidden({ timeout: 8_000 });
});

test("tablet: two phones side by side", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/app");
  for (const side of [you(page), them(page)]) await expect(side.locator("[data-frame]")).toHaveAttribute("data-frame", "phone");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(await axe(page)).toEqual([]);
});

for (const width of [390, 360]) {
  test.describe(`on a ${width} px phone`, () => {
    test.use({ viewport: { width, height: 664 }, isMobile: true, hasTouch: true });
    test("one screen at a time, with a toggle, and their side is labelled a preview", async ({ page }) => {
      await page.goto("/app");
      await expect(them(page)).toHaveCount(0);
      const b = (await page.locator("[data-frame]").boundingBox())!;
      expect(b.width).toBe(width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      const play = (await page.getByRole("button", { name: "Watch it end to end" }).boundingBox())!;
      expect(play.y + play.height).toBeLessThanOrEqual(664);
      const heights = await page.locator("label:visible, a:visible, button:visible").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
      for (const h of heights) expect(h).toBeGreaterThanOrEqual(48);
      // Skipping the wait follows the cards to their screen.
      await toResults(page);
      await press(page, "Review the translation");
      await press(page, "Use the plainer words");
      await press(page, "Go to approval");
      await press(page, "Approve and share 4 cards");
      await page.getByRole("button", { name: "Skip the wait" }).click();
      await expect(them(page).getByText("Bà Lan ơi,")).toBeVisible();
      await page.reload();
      await flip(page, "Screen", "Your loved one");
      await expect(you(page)).toHaveCount(0);
      // A fresh demo starts with their phone's setup.
      await expect(page.getByText("Choose a language")).toBeVisible();
      expect(await axe(page)).toEqual([]);
    });
  });
}

for (const path of ["/app", "/app/own"]) {
  test(`${path}: nothing jumps while the page loads on a desktop`, async ({ page }) => {
    await page.setViewportSize({ width: 1350, height: 940 });
    await page.addInitScript(() => {
      const w = window as unknown as { shift: number };
      w.shift = 0;
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (w.shift += (e as unknown as { value: number }).value))).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(path);
    await expect(page.locator('[data-side="you"]')).toBeVisible();
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => (window as unknown as { shift: number }).shift)).toBeLessThan(0.02);
  });
}
