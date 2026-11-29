import { expect, test } from "@playwright/test";
import { box, fill, heroText, monthly, num, openAdvanced, setSwitch, typeInto, watchErrors } from "./helpers";

let errors: string[] = [];
test.beforeEach(({ page }) => {
  errors = watchErrors(page);
});
test.afterEach(() => {
  expect(errors).toEqual([]);
});

test.describe("defaults and labels", () => {
  test("every field is named by its visible label", async ({ page }) => {
    await page.goto("/");
    for (const name of ["Goal amount (IDR)", "Years to goal", "Already saved (IDR)", "Yearly increase in saving", "Expected return"]) {
      await expect(box(page, name)).toHaveCount(1);
    }
    await expect(page.getByRole("switch", { name: "Goal is in today's prices" })).toHaveAttribute("aria-checked", "true");
    await expect(page.locator(".advanced")).not.toHaveAttribute("open", "");
  });

  test("default answer: Rp 24B in today's prices, 6.2% compound, 20 years, 3% inflation", async ({ page }) => {
    await page.goto("/");
    expect(await monthly(page)).toBe(93_477_183);
    expect(await heroText(page)).toMatch(/Your goal in \d{4} money: Rp\s43\.35\sbillion/);
  });

  test("clicking a typed-only label focuses its box", async ({ page }) => {
    await page.goto("/");
    await page.getByText("Already saved (IDR)", { exact: true }).click();
    await expect(box(page, "Already saved (IDR)")).toBeFocused();
  });
});

// docs/research/2026-11-30-calculator-inputs.md, section 7, typed through the real form.
test.describe("research scenarios through the UI", () => {
  const cases: Array<[string, Parameters<typeof fill>[1], number]> = [
    ["1: old formula (simple)", { goal: "24", years: "20", rate: "6.2", mode: "Simple rate" }, 50_724_055],
    ["1b: compound", { goal: "24", years: "20", rate: "6.2" }, 51_756_050],
    ["2: time deposit, 20% tax", { goal: "0.5", years: "5", rate: "4.5", preset: "Time deposit / savings" }, 7_632_179],
    ["3: bonds + 1.5% fees", { goal: "1", years: "10", rate: "7", preset: "Government bonds (ORI, SBR, SR, ST)", fee: "1.5" }, 6_576_514],
    ["4: today's prices, 3% inflation", { goal: "2", years: "15", rate: "6", today: true, inflation: "3" }, 10_860_250],
    ["5: saved + rising deposits", { goal: "3", years: "20", rate: "8", saved: "0.1", raise: "5" }, 3_045_191],
    ["6: stocks, 0.1% exit cost", { goal: "5", years: "25", rate: "10", preset: "Stocks" }, 4_058_140],
    [
      "7: every factor",
      { goal: "24", years: "20", rate: "6.2", today: true, inflation: "3", saved: "1", raise: "5", tax: "10", fee: "0.5" },
      65_325_587,
    ],
    ["E1: 0% return", { goal: "1.2", years: "10", rate: "0" }, 10_000_000],
    ["E2: 100% tax", { goal: "1.2", years: "10", rate: "6", tax: "100" }, 10_000_000],
    ["E3: fees above return", { goal: "1.2", years: "10", rate: "1", fee: "2" }, 10_506_503],
    ["E5: inflation above return", { goal: "1", years: "10", rate: "2", today: true, inflation: "4" }, 11_163_499],
  ];
  for (const [name, scenario, want] of cases) {
    test(name, async ({ page }) => {
      await fill(page, scenario);
      expect(Math.abs((await monthly(page)) - want)).toBeLessThanOrEqual(1);
    });
  }

  test("E4a: already on track", async ({ page }) => {
    await fill(page, { goal: "1", years: "10", rate: "5", saved: "1.2" });
    const text = await heroText(page);
    expect(text).toMatch(/You're already on track/);
    expect(text).toMatch(/grows to Rp\s1\.95\sbillion/);
    expect(await monthly(page)).toBe(0);
  });

  test("notices explain unusual inputs", async ({ page }) => {
    await fill(page, { goal: "1.2", years: "10", rate: "6", tax: "100" });
    await expect(page.locator(".notice")).toContainText(["All returns go to tax."]);
    await fill(page, { goal: "1.2", years: "10", rate: "1", fee: "2" });
    await expect(page.locator(".notice").first()).toContainText("costs are higher than your return");
    await fill(page, { goal: "1", years: "10", rate: "2", today: true, inflation: "4" });
    await expect(page.locator(".notice").first()).toContainText("grows slower than prices");
  });
});

test.describe("rising deposits", () => {
  test("the rising message appears only when deposits really rise", async ({ page }) => {
    await fill(page, { goal: "3", years: "20", rate: "8", raise: "5" });
    expect(await heroText(page)).toMatch(/Start by saving.*up to Rp [\d,]+ a month in year 20/);
    await typeInto(page, "Years to goal", "1");
    expect(await heroText(page)).not.toMatch(/Start by saving|more each year/);
  });
});

test.describe("old shared links", () => {
  test("open with the answer they showed when shared", async ({ page }) => {
    await page.goto("/?t=24B&r=6.2&y=20");
    expect(await monthly(page)).toBe(50_724_055);
    await expect(page).toHaveURL(/\/$/);
  });
});

test.describe("typing", () => {
  test("decimal comma, units and thousands commas", async ({ page }) => {
    await page.goto("/");
    await typeInto(page, "Goal amount (IDR)", "24,5");
    await expect(page.locator(".field-help").first()).toContainText("Rp 24,500,000,000");
    await typeInto(page, "Expected return", "7%");
    await expect(box(page, "Expected return")).toHaveValue("7");
    await typeInto(page, "Already saved (IDR)", "0,25");
    await expect(box(page, "Already saved (IDR)")).toHaveValue("0.25");
    await expect(page.getByText("= Rp 250,000,000.", { exact: false })).toBeVisible();
  });

  for (const [name, text] of [
    ["Goal amount (IDR)", "5000"],
    ["Already saved (IDR)", "-1"],
    ["Years to goal", "2.5"],
    ["Yearly increase in saving", "50"],
    ["Expected return", "abc"],
  ] as const) {
    test(`"${name}" rejects "${text}" and restores the value`, async ({ page }) => {
      await page.goto("/");
      const before = await box(page, name).inputValue();
      await typeInto(page, name, text);
      await expect(box(page, name)).toHaveValue(before);
      await expect(page.locator(".field-error")).toHaveCount(1);
      await expect(box(page, name)).toHaveAttribute("aria-invalid", "true");
    });
  }

  test("Escape restores, and a fast first key is never lost", async ({ page }) => {
    await page.goto("/");
    await typeInto(page, "Years to goal", "9", "Escape");
    await expect(box(page, "Years to goal")).toHaveValue("20");
    await box(page, "Goal amount (IDR)").click();
    await page.keyboard.type("15");
    await page.keyboard.press("Enter");
    await expect(box(page, "Goal amount (IDR)")).toHaveValue("15");
  });
});

test.describe("presets", () => {
  test("a preset fills tax and exit cost; editing switches to Custom and back", async ({ page }) => {
    await page.goto("/");
    const menu = page.getByLabel("Where you'll invest");
    await menu.selectOption({ label: "Time deposit / savings" });
    await openAdvanced(page);
    await expect(box(page, "Tax on returns")).toHaveValue("20");
    await typeInto(page, "Tax on returns", "12.5", null);
    await expect(box(page, "Tax on returns")).toBeFocused();
    await expect(box(page, "Tax on returns")).toHaveValue("12.5");
    await page.keyboard.press("Enter");
    await expect(menu).toHaveValue("custom");
    await typeInto(page, "Tax on returns", "20");
    await expect(menu).toHaveValue("deposit");
  });

  test("Gold fills its exit cost; Custom opens Advanced", async ({ page }) => {
    await page.goto("/");
    const menu = page.getByLabel("Where you'll invest");
    await menu.selectOption({ label: "Gold" });
    await openAdvanced(page);
    await expect(box(page, "Exit cost")).toHaveValue("0.25");
    await page.locator(".advanced summary").click();
    await menu.selectOption({ label: "Custom" });
    await expect(page.locator(".advanced")).toHaveAttribute("open", "");
  });

  test("inflation is editable only when the goal is in today's prices", async ({ page }) => {
    await page.goto("/");
    await openAdvanced(page);
    await expect(box(page, "Inflation")).toBeEnabled();
    await setSwitch(page, "Goal is in today's prices", false);
    await expect(box(page, "Inflation")).toBeDisabled();
    expect(await heroText(page)).not.toMatch(/money:/);
  });
});

test.describe("table", () => {
  const rows = async (page: import("@playwright/test").Page) =>
    page.$$eval("tbody tr", (r) => r.map((x) => [...x.children].map((c) => c.textContent ?? "")));
  const heads = async (page: import("@playwright/test").Page) =>
    page.$$eval("thead th", (t) => t.map((x) => x.textContent));

  test("columns appear when they apply, and every row reconciles", async ({ page }) => {
    await fill(page, { goal: "3", years: "20", rate: "8", saved: "0.1", raise: "5", today: true });
    await page.getByRole("button", { name: "Table", exact: true }).click();
    expect(await heads(page)).toEqual(["Year", "Monthly saving", "Total deposited", "Returns", "Balance", "In today's money"]);
    const r = await rows(page);
    expect(r).toHaveLength(20);
    for (const row of r) expect(num(row[2]) + num(row[3])).toBe(num(row[4]));
    expect(num(r[0]![2])).toBe(100_000_000 + 12 * num(r[0]![1]));
  });

  test("tax and fee columns reconcile; exit cost rows keep the goal", async ({ page }) => {
    await fill(page, { goal: "1", years: "10", rate: "7", preset: "Government bonds (ORI, SBR, SR, ST)", fee: "1.5" });
    await page.getByRole("button", { name: "Table", exact: true }).click();
    expect(await heads(page)).toEqual(["Year", "Total deposited", "Gross returns", "Tax paid", "Fees paid", "Balance"]);
    for (const row of await rows(page)) {
      expect(num(row[1]) + num(row[2]) - num(row[3]) - num(row[4])).toBe(num(row[5]));
    }
    await fill(page, { goal: "5", years: "25", rate: "10", preset: "Stocks" });
    await page.getByRole("button", { name: "Table", exact: true }).click();
    const foot = await page.$$eval("tfoot tr", (r) => r.map((x) => x.textContent ?? ""));
    expect(foot[0]).toMatch(/Exit cost/);
    expect(num(foot[1] ?? "")).toBeGreaterThanOrEqual(5e9);
  });
});

test.describe("chart", () => {
  test("today's money view shows the goal as typed", async ({ page }) => {
    await fill(page, { goal: "2", years: "15", rate: "6", today: true, inflation: "3" });
    const label = () => page.locator(".chart svg").getAttribute("aria-label");
    expect(await label()).toMatch(/goal Rp 3,115,934,83\d/);
    await setSwitch(page, "Today's money", true);
    expect(await label()).toMatch(/in today's money.*goal Rp 2,000,000,000/);
    await setSwitch(page, "Goal is in today's prices", false);
    await expect(page.getByRole("switch", { name: "Today's money" })).toHaveCount(0);
  });
});
