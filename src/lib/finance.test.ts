import { describe, expect, it } from "vitest";
import { planSavings, requiredMonthlyExact } from "./finance";

describe("planSavings", () => {
  it("matches the reference case (24B, 6.2%, 20 years)", () => {
    const plan = planSavings({ target: 24e9, annualRatePct: 6.2, years: 20 });
    // Exact value is 50,724,054.0985...; rounded up so the target is reached.
    expect(plan.monthly).toBe(50_724_055);
    expect(plan.months).toBe(240);
    expect(plan.totalPrincipal).toBe(50_724_055 * 240);
    expect(plan.finalBalance).toBeGreaterThanOrEqual(24e9);
    expect(plan.totalPrincipal + plan.totalGain).toBe(plan.finalBalance);
  });

  it("year 1 balance follows end-of-month deposits", () => {
    const plan = planSavings({ target: 24e9, annualRatePct: 6.2, years: 20 });
    const r = 0.062 / 12;
    const expected = (plan.monthly * Math.expm1(12 * Math.log1p(r))) / r;
    expect(plan.points[12]?.balance).toBe(Math.round(expected));
  });

  it("handles 0% return without negative zero or drift", () => {
    const plan = planSavings({ target: 1e7, annualRatePct: 0, years: 7 });
    expect(plan.monthly).toBe(Math.ceil(1e7 / 84));
    for (const p of plan.points) {
      expect(p.gain).toBe(0);
      expect(Object.is(p.gain, -0)).toBe(false);
    }
  });

  it("is exact when the target divides evenly at 0%", () => {
    const plan = planSavings({ target: 24e9, annualRatePct: 0, years: 20 });
    expect(plan.monthly).toBe(100_000_000);
    expect(plan.finalBalance).toBe(24e9);
  });

  it("keeps the precise annuity factor for very small rates", () => {
    const r = 0.001 / 100 / 12;
    const months = 12;
    let series = 0;
    for (let k = 0; k < months; k++) series += Math.pow(1 + r, k);
    const exact = requiredMonthlyExact(1e9, 0.001, months);
    expect(Math.abs(exact * series - 1e9) / 1e9).toBeLessThan(1e-12);
  });

  it("holds its invariants across the whole input range", () => {
    const targets = [1e5, 1e7, 3.3e8, 7.77e9, 24e9, 1e11, 1e13, 1e15];
    const rates = [0, 0.1, 3.5, 6.2, 12, 16.1, 20];
    const yearsList = [1, 2, 7, 20, 33, 50];
    for (const target of targets) {
      for (const annualRatePct of rates) {
        for (const years of yearsList) {
          const plan = planSavings({ target, annualRatePct, years });
          const exact = requiredMonthlyExact(target, annualRatePct, years * 12);
          const ctx = `${target} ${annualRatePct}% ${years}y`;
          expect(plan.points, ctx).toHaveLength(years * 12 + 1);
          expect(Number.isInteger(plan.monthly), ctx).toBe(true);
          // Rounded up by less than one rupiah (float tolerance at 10^15 scale).
          expect(plan.monthly - exact, ctx).toBeGreaterThan(-1e-3);
          expect(plan.monthly - exact, ctx).toBeLessThan(1 + 1e-3);
          expect(plan.finalBalance, ctx).toBeGreaterThanOrEqual(target);
          for (const p of plan.points) {
            expect(p.principal + p.gain, ctx).toBe(p.balance);
            expect(p.gain, ctx).toBeGreaterThanOrEqual(0);
          }
        }
      }
    }
  });

  it("rejects invalid input", () => {
    expect(() => planSavings({ target: 0, annualRatePct: 5, years: 1 })).toThrow(RangeError);
    expect(() => planSavings({ target: NaN, annualRatePct: 5, years: 1 })).toThrow(RangeError);
    expect(() => planSavings({ target: 1e9, annualRatePct: -1, years: 1 })).toThrow(RangeError);
    expect(() => planSavings({ target: 1e9, annualRatePct: 5, years: 0 })).toThrow(RangeError);
    expect(() => planSavings({ target: 1e9, annualRatePct: 5, years: 1.5 })).toThrow(RangeError);
  });
});
