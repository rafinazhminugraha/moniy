import { expect, type Page } from "@playwright/test";

/** Digits only: "Rp 1,234" -> 1234. */
export const num = (s: string | null | undefined) => Number(String(s ?? "").replace(/[^\d]/g, ""));

export const box = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });

/** Clicks a typed box, replaces its text key by key (as a person types), then presses a key. */
export async function typeInto(page: Page, name: string, text: string, key: string | null = "Enter") {
  await box(page, name).click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Backspace");
  if (text) await page.keyboard.type(text, { delay: 5 });
  if (key) await page.keyboard.press(key);
}

export const monthly = async (page: Page) => num(await page.locator(".hero-value").textContent());
export const heroText = async (page: Page) => ((await page.locator(".hero").textContent()) ?? "").replace(/\s+/g, " ");

export async function setSwitch(page: Page, name: string, on: boolean) {
  const sw = page.getByRole("switch", { name });
  if ((await sw.getAttribute("aria-checked")) !== String(on)) await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", String(on));
}

export async function openAdvanced(page: Page) {
  if (!(await page.locator(".advanced").evaluate((d) => (d as HTMLDetailsElement).open))) {
    await page.locator(".advanced summary").click();
  }
}

export interface Scenario {
  goal: string;
  years: string;
  rate: string;
  today?: boolean;
  inflation?: string;
  mode?: "Compound growth" | "Simple rate";
  saved?: string;
  raise?: string;
  preset?: string;
  tax?: string;
  fee?: string;
  exit?: string;
}

/** Fills the form like a person: preset first, then the numbers. */
export async function fill(page: Page, s: Scenario) {
  await page.goto("/");
  await setSwitch(page, "Goal is in today's prices", s.today ?? false);
  if (s.mode || s.inflation !== undefined || s.tax !== undefined || s.fee !== undefined || s.exit !== undefined) {
    await openAdvanced(page);
  }
  if (s.mode) await page.getByRole("button", { name: s.mode, exact: true }).click();
  if (s.inflation !== undefined) await typeInto(page, "Inflation", s.inflation);
  if (s.preset) await page.getByLabel("Where you'll invest").selectOption({ label: s.preset });
  await typeInto(page, "Goal amount (IDR)", s.goal);
  await typeInto(page, "Years to goal", s.years);
  await typeInto(page, "Expected return", s.rate);
  if (s.saved) await typeInto(page, "Already saved (IDR)", s.saved);
  if (s.raise) await typeInto(page, "Yearly increase in saving", s.raise);
  if (s.tax !== undefined) await typeInto(page, "Tax on returns", s.tax);
  if (s.fee !== undefined) await typeInto(page, "Yearly fees", s.fee);
  if (s.exit !== undefined) await typeInto(page, "Exit cost", s.exit);
}

/** Fails the test on any console error or uncaught page error. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  return errors;
}
