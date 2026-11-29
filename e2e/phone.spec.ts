import { expect, test } from "@playwright/test";
import { box, monthly, watchErrors } from "./helpers";

test("phone: fits the screen, easy to tap, no iOS zoom", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(await overflow()).toBe(0);
  for (const sel of [".number-box", ".switch-row", ".segmented button", ".select-box select"]) {
    const heights = await page.$$eval(sel, (e) => e.map((x) => Math.round(x.getBoundingClientRect().height)));
    for (const h of heights) expect(h, sel).toBeGreaterThanOrEqual(44);
  }
  const sizes = await page.$$eval(".number-box input, select", (e) => e.map((x) => getComputedStyle(x).fontSize));
  for (const s of sizes) expect(s).toBe("16px");
  await page.locator(".advanced summary").click();
  expect(await overflow()).toBe(0);
  expect(errors).toEqual([]);
});

test("phone: tap the unit, type, done", async ({ page }) => {
  await page.goto("/");
  await page.locator(".number-unit").first().tap();
  await page.keyboard.type("9");
  await page.keyboard.press("Enter");
  await expect(page.locator(".field-help").first()).toContainText("Rp 9,000,000,000");
  expect(await monthly(page)).toBeGreaterThan(0);
  await expect(box(page, "Goal amount (IDR)")).toHaveValue("9");
});

test("phone: chart tooltip stays after a tap and closes on a tap outside", async ({ page }) => {
  await page.goto("/");
  await page.locator(".chart").tap({ position: { x: 200, y: 100 } });
  await expect(page.locator(".tip")).toBeVisible();
  await page.locator(".hero").tap();
  await expect(page.locator(".tip")).toHaveCount(0);
});
