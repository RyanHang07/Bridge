import { expect, test, type Page } from "@playwright/test";

// Teach-back on their phone: three picture choices, never yes/no; a different pick gets the facts said
// another way and the question again; nothing is marked wrong; your side sees how Bridge explained it.

const you = (page: Page) => page.locator('[data-side="you"]');
const them = (page: Page) => page.locator('[data-side="loved-one"]');
const press = (page: Page, name: string | RegExp) => you(page).getByRole("button", { name }).click();

async function axe(page: Page) {
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  return page.evaluate(async () => {
    const { axe } = window as unknown as { axe: { run: (d: Document) => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } };
    return (await axe.run(document)).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 160)).join(" | ")}`);
  });
}

async function toTheirPhone(page: Page, lang: "vi" | "es") {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app");
  if (lang === "es") await page.getByRole("radio", { name: "Español" }).check({ force: true });
  for (const n of ["Start the demo", "Skip setup", "Use the demo note", "Skip the replay"]) await press(page, n);
  await you(page).getByRole("radio", { name: "deltoid" }).click();
  await press(page, "Confirm: deltoid");
  await press(page, "Skip the replay");
  await press(page, "Review the translation");
  if (lang === "vi") await press(page, "Use the plainer words");
  await press(page, "Go to approval");
  await press(page, /Approve and share/);
  await page.getByRole("button", { name: "Skip the wait" }).click();
}

for (const lang of ["vi", "es"] as const) {
  test(`${lang}: a check after Medicines and after Warnings, framed as checking Bridge`, async ({ page }) => {
    test.setTimeout(60_000);
    await toTheirPhone(page, lang);
    const next = them(page).getByRole("button", { name: lang === "vi" ? "Tiếp" : "Siguiente" });
    const result = (k: string) => you(page).locator(`[data-teach-result="${k}"]`);
    await expect(result("medicine")).toHaveText("Not asked yet.");
    await next.click(); // hello
    await next.click(); // the medicine card

    // Medicines: three pictures with words, never yes/no; the card stays in view, small.
    const q = them(page).locator('[data-teach="medicine"]');
    await expect(q.getByRole("button")).toHaveCount(3);
    await expect(q.locator("svg[data-pic]")).toHaveCount(3);
    await expect(q).not.toContainText(/^(có|không|sí|no)$/i);
    await expect(them(page).locator("[data-teach-card]")).toContainText(lang === "vi" ? "1 viên (500 mg), sáng và tối cùng bữa ăn" : "500 mg, con el desayuno y con la cena");
    for (const h of await them(page).getByRole("button").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(64);
    expect(await axe(page)).toEqual([]);
    await q.locator('[data-choice="meals"]').click();
    await expect(them(page).getByRole("status")).toContainText(lang === "vi" ? "Bridge giải thích rõ rồi" : "Bridge lo explicó bien");
    await expect(result("medicine")).toHaveText("Clear the first time.");
    await next.click();
    await next.click(); // the important card

    // Warnings: a different pick says it another way and asks again; nothing says wrong, nothing is red.
    const w = them(page).locator('[data-teach="warning"]');
    await w.locator('[data-choice="sleep"]').click();
    await expect(them(page).getByRole("status")).toContainText(lang === "vi" ? "ăn đồ ngọt, rồi đo đường lại" : "coma algo con azúcar");
    await expect(w.locator('[data-choice="sweet"]')).toBeEnabled();
    await expect(them(page).locator("[data-screen]")).not.toContainText(/sai rồi|incorrect|wrong|incorrecto/i);
    const reds = await them(page).locator("[data-screen] *").evaluateAll((els) => els.filter((e) => /198, 40, 40/.test(getComputedStyle(e).color + getComputedStyle(e).backgroundColor + getComputedStyle(e).borderColor)).length);
    expect(reds).toBe(0);
    expect(await axe(page)).toEqual([]);
    await w.locator('[data-choice="sweet"]').click();
    await expect(result("warning")).toHaveText("Bridge said it another way, then it was clear.");

    // Each check has its own clips, 20 seconds or less.
    for (const id of ["medicine", "warning"])
      for (const part of ["ask", "again"]) {
        const s = await page.evaluate(async (src) => {
          const a = new Audio(src);
          await new Promise((r, j) => ((a.onloadedmetadata = r), (a.onerror = j)));
          return a.duration;
        }, `/audio/${lang}-teach-${id}-${part}.mp3`);
        expect(s, `${id} ${part}`).toBeGreaterThan(2);
        expect(s, `${id} ${part}`).toBeLessThanOrEqual(20);
      }
  });
}

test("moving on without answering is fine, and your side says so kindly", async ({ page }) => {
  test.setTimeout(60_000);
  await toTheirPhone(page, "vi");
  for (let i = 0; i < 3; i++) await them(page).getByRole("button", { name: "Tiếp" }).click();
  await expect(you(page).locator('[data-teach-result="medicine"]')).toHaveText("They moved on without answering.");
});
