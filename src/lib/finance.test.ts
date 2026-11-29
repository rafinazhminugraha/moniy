import { describe, expect, it } from "vitest";
import { planSavings, type SavingsInput } from "./finance";

/** Everything off: no inflation, tax, fees, exit cost, starting balance or rising deposits. */
const BASE: SavingsInput = {
  target: 24e9,
  years: 20,
  saved: 0,
  returnPct: 6.2,
  returnMode: "compound",
  raisePct: 0,
  todayPrices: false,
  inflationPct: 0,
  taxPct: 0,
  feePct: 0,
  exitPct: 0,
};
const plan = (over: Partial<SavingsInput>) => planSavings({ ...BASE, ...over });
const near = (got: number, want: number, tol: number) => expect(Math.abs(got - want)).toBeLessThanOrEqual(tol);

// Test cases from docs/research/2026-11-30-calculator-inputs.md, section 7.
// Tolerance as the research suggests: +-1 rupiah for P, +-1,000 rupiah for totals.
describe("research test cases", () => {
  it("1: regression of the old formula (simple mode)", () => {
    const p = plan({ returnMode: "simple" });
    expect(p.monthly).toBe(50_724_055);
    expect(p.end.deposited).toBe(12_173_773_200);
    expect(p.end.balance - p.end.deposited).toBe(11_826_227_227);
  });

  it("1b: same, compound mode", () => {
    const p = plan({});
    expect(p.monthly).toBe(51_756_050);
    expect(p.end.deposited).toBe(12_421_452_000);
  });

  it("2: time deposit, 20% tax", () => {
    const p = plan({ target: 0.5e9, returnPct: 4.5, years: 5, taxPct: 20 });
    near(p.monthly, 7_632_179, 1);
    near(p.end.gross, 52_586_596, 1000);
    near(p.end.tax, 10_517_319, 1000);
    near(plan({ target: 0.5e9, returnPct: 4.5, years: 5 }).monthly, 7_463_605, 1);
  });

  it("3: bonds, 10% tax and 1.5% fees", () => {
    const p = plan({ target: 1e9, returnPct: 7, years: 10, taxPct: 10, feePct: 1.5 });
    near(p.monthly, 6_576_514, 1);
    near(p.end.deposited, 789_181_680, 1000);
    near(p.end.gross, 310_518_790, 1000);
    near(p.end.tax, 31_051_879, 1000);
    near(p.end.fee, 68_648_480, 1000);
    near(plan({ target: 1e9, returnPct: 7, years: 10 }).monthly, 5_846_185, 1);
  });

  it("4: goal in today's prices, 3% inflation", () => {
    const p = plan({ target: 2e9, returnPct: 6, years: 15, inflationPct: 3, todayPrices: true });
    near(p.monthly, 10_860_250, 1);
    near(p.goal, 3_115_934_833, 1);
    near(p.end.deposited, 1_954_845_000, 1000);
    near(plan({ target: 2e9, returnPct: 6, years: 15, inflationPct: 3, todayPrices: false }).monthly, 6_970_781, 1);
  });

  it("5: already saved plus deposits rising 5% a year", () => {
    const p = plan({ target: 3e9, returnPct: 8, years: 20, saved: 1e8, raisePct: 5 });
    near(p.monthly, 3_045_191, 1);
    near(p.lastMonthly, 7_695_046, 1);
    near(p.end.deposited, 1_208_305_750, 1000);
    near(p.savedGrowsTo, 466_095_714, 1);
    near(plan({ target: 3e9, returnPct: 8, years: 20 }).monthly, 5_272_417, 1);
  });

  it("6: stocks, 0.1% exit cost", () => {
    const p = plan({ target: 5e9, returnPct: 10, years: 25, exitPct: 0.1 });
    near(p.monthly, 4_058_140, 1);
    near(p.required, 5_005_005_005, 1);
    expect(p.keep).toBeGreaterThanOrEqual(5e9);
    near(plan({ target: 5e9, returnPct: 10, years: 25 }).monthly, 4_054_082, 1);
  });

  it("7: every factor together", () => {
    const p = plan({
      target: 24e9,
      returnPct: 6.2,
      years: 20,
      taxPct: 10,
      feePct: 0.5,
      inflationPct: 3,
      todayPrices: true,
      saved: 1e9,
      raisePct: 5,
    });
    near(p.monthly, 65_325_587, 1);
    near(p.lastMonthly, 165_074_505, 1);
    near(p.goal, 43_346_669_632, 1);
    near(p.end.deposited, 25_920_634_338, 1000);
    near(p.end.gross, 20_103_139_602, 1000);
    near(p.end.tax, 2_010_313_960, 1000);
    near(p.end.fee, 1_666_790_292, 1000);
    near(p.end.balance, 43_346_669_687, 1000);
  });

  it("E1: 0% return is exact", () => {
    expect(plan({ target: 1.2e9, returnPct: 0, years: 10 }).monthly).toBe(10_000_000);
  });

  it("E2: 100% tax", () => {
    const p = plan({ target: 1.2e9, returnPct: 6, years: 10, taxPct: 100 });
    expect(p.monthly).toBe(10_000_000);
    near(p.end.gross, 347_543_110, 1000);
    near(p.end.tax, 347_543_110, 1000);
  });

  it("E3: fees above the return", () => {
    const p = plan({ target: 1.2e9, returnPct: 1, years: 10, feePct: 2 });
    near(p.monthly, 10_506_503, 1);
    near(p.end.gross, 60_229_185, 1000);
    near(p.end.fee, 121_009_479, 1000);
    near(p.end.deposited, 1_260_780_360, 1000);
    expect(p.netMonthlyFactor).toBeLessThan(1);
  });

  it("E4a: already saved more than enough", () => {
    const p = plan({ target: 1e9, returnPct: 5, years: 10, saved: 1.2e9 });
    expect(p.monthly).toBe(0);
    near(p.savedGrowsTo, 1_954_673_552, 1);
    expect(p.end.deposited).toBe(0);
  });

  it("E4b: above the goal today but shrinking", () => {
    const p = plan({ target: 1e9, returnPct: 0, years: 10, saved: 1.1e9, feePct: 2 });
    near(p.monthly, 914_584, 1);
    near(p.savedGrowsTo, 900_453_573, 1);
  });

  it("E5: inflation above the return", () => {
    const p = plan({ target: 1e9, returnPct: 2, years: 10, inflationPct: 4, todayPrices: true });
    near(p.monthly, 11_163_499, 1);
    near(p.goal, 1_480_244_285, 1);
    near(p.end.deposited, 1_339_619_880, 1000);
    near(plan({ target: 1e9, returnPct: 2, years: 10, inflationPct: 4 }).monthly, 7_541_660, 1);
  });
});

describe("invariants across the input range", () => {
  const targets = [1e6, 3.3e8, 24e9, 1e12];
  const returns = [0, 0.1, 6.2, 20];
  const years = [1, 7, 30, 50];
  const variants: Array<Partial<SavingsInput>> = [
    {},
    { returnMode: "simple" },
    { todayPrices: true, inflationPct: 3 },
    { todayPrices: true, inflationPct: 10 },
    { saved: 5e8 },
    { raisePct: 5 },
    { raisePct: 20 },
    { taxPct: 20 },
    { taxPct: 100 },
    { feePct: 5 },
    { exitPct: 10 },
    { saved: 1e9, raisePct: 5, taxPct: 10, feePct: 0.5, todayPrices: true, inflationPct: 3, exitPct: 0.25 },
  ];

  it("reaches the goal, reconciles every month, and is the smallest whole-rupiah deposit", () => {
    for (const target of targets)
      for (const returnPct of returns)
        for (const y of years)
          for (const v of variants) {
            const input = { ...BASE, target, returnPct, years: y, ...v };
            const p = planSavings(input);
            const ctx = JSON.stringify({ target, returnPct, y, ...v });
            expect(Number.isInteger(p.monthly), ctx).toBe(true);
            expect(p.points, ctx).toHaveLength(y * 12 + 1);
            // Reaches what is needed (to the rupiah), and the goal is kept after the exit cost.
            expect(p.end.balance, ctx).toBeGreaterThanOrEqual(Math.floor(p.required));
            expect(p.keep, ctx).toBeGreaterThanOrEqual(Math.floor(p.goal) - 1);
            for (const m of p.points) {
              expect(p.saved + m.deposited + m.gross - m.tax - m.fee, ctx).toBe(m.balance);
              expect(m.tax, ctx).toBeGreaterThanOrEqual(0);
              expect(m.fee, ctx).toBeGreaterThanOrEqual(0);
              expect(Object.is(m.gross, -0) || Object.is(m.tax, -0) || Object.is(m.fee, -0), ctx).toBe(false);
            }
            // One rupiah less a month would fall short (minimality), unless nothing is needed.
            if (p.monthly > 1) {
              const less = planSavingsWithDeposit(input, p.monthly - 1);
              expect(less, ctx).toBeLessThan(p.required);
            }
          }
  });

  it("deposits rise once a year and stay whole rupiah", () => {
    const p = plan({ raisePct: 5 });
    for (let k = 1; k <= p.months; k++) {
      const m = p.points[k];
      expect(Number.isInteger(m?.deposit)).toBe(true);
      if (k > 1 && (k - 1) % 12 !== 0) expect(m?.deposit).toBe(p.points[k - 1]?.deposit);
    }
    expect(p.points[13]?.deposit).toBeGreaterThan(p.points[12]?.deposit ?? 0);
  });

  it("rejects invalid input", () => {
    expect(() => plan({ target: 0 })).toThrow(RangeError);
    expect(() => plan({ target: NaN })).toThrow(RangeError);
    expect(() => plan({ years: 0 })).toThrow(RangeError);
    expect(() => plan({ years: 1.5 })).toThrow(RangeError);
    expect(() => plan({ returnPct: -1 })).toThrow(RangeError);
    expect(() => plan({ saved: -1 })).toThrow(RangeError);
    expect(() => plan({ taxPct: 101 })).toThrow(RangeError);
    expect(() => plan({ feePct: 13 })).toThrow(RangeError);
    expect(() => plan({ exitPct: 100 })).toThrow(RangeError);
  });
});

/** Final balance (float) when depositing `first` in year 1, raised yearly the same way the plan does. */
function planSavingsWithDeposit(input: SavingsInput, first: number): number {
  const r = input.returnMode === "simple" ? input.returnPct / 1200 : Math.expm1(Math.log1p(input.returnPct / 100) / 12);
  const t = input.taxPct / 100;
  const f = input.feePct / 100;
  const g = input.raisePct / 100;
  let b = Math.round(input.saved);
  for (let k = 1; k <= input.years * 12; k++) {
    const y = Math.floor((k - 1) / 12);
    const d = y === 0 ? first : Math.ceil(first * Math.pow(1 + g, y) - 1e-6);
    b = b + b * r - b * r * t - (b * f) / 12 + d;
  }
  return b;
}
