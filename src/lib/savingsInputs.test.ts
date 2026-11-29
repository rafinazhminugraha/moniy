import { describe, expect, it } from "vitest";
import { INSTRUMENTS } from "./instruments";
import {
  DEFAULT_INPUTS,
  LIMITS,
  hasInputParams,
  isValid,
  normalizeInputs,
  shownInstrument,
  readInputsFromSearch,
  stripInputParams,
  toPlanInput,
  withCost,
  withInstrument,
} from "./savingsInputs";
import { planSavings } from "./finance";

describe("links", () => {
  // Old links were made with a goal in future money and a simple rate: they open with that model.
  const OLD = { ...DEFAULT_INPUTS, todayPrices: false, returnMode: "simple" as const };

  it("reads short and legacy parameters with the model they were made with", () => {
    expect(readInputsFromSearch("?t=4B&r=16.1&y=20")).toEqual({ ...OLD, target: 4e9, rate: 16.1, years: 20 });
    expect(readInputsFromSearch("?target=4000000000&rate=16.1&years=20")).toEqual({
      ...OLD,
      target: 4e9,
      rate: 16.1,
      years: 20,
    });
    expect(readInputsFromSearch("?t=1.5B&r=6.25&y=7")).toEqual({ ...OLD, target: 1.5e9, rate: 6.25, years: 7 });
    expect(readInputsFromSearch("?r=6.256")).toEqual({ ...OLD, rate: 6.26 });
  });

  it("an old link shows the answer it showed when it was shared", () => {
    const plan = planSavings(toPlanInput(readInputsFromSearch("?t=24B&r=6.2&y=20")));
    expect(plan.monthly).toBe(50_724_055);
  });

  it("falls back to defaults on bad or missing values", () => {
    expect(readInputsFromSearch("")).toEqual(DEFAULT_INPUTS);
    expect(readInputsFromSearch("?utm_source=wa")).toEqual(DEFAULT_INPUTS);
    expect(readInputsFromSearch("?t=abc&r=x&y=")).toEqual(OLD);
    expect(readInputsFromSearch("?t=5")).toEqual(OLD); // below the 1M minimum
    expect(readInputsFromSearch("?t=2T")).toEqual(OLD); // above the 1T maximum
  });

  it("clamps out-of-range values", () => {
    expect(readInputsFromSearch("?r=99&y=500")).toEqual({ ...OLD, rate: 20, years: 50 });
    expect(normalizeInputs({ rate: -3, years: 0.2 })).toEqual({ ...DEFAULT_INPUTS, rate: 0, years: 1 });
  });

  it("strips only calculator parameters", () => {
    expect(hasInputParams("?t=4B")).toBe(true);
    expect(hasInputParams("?utm_source=wa")).toBe(false);
    expect(stripInputParams("?t=4B&r=1&y=2&view=table")).toBe("");
    expect(stripInputParams("?t=4B&utm_source=wa")).toBe("?utm_source=wa");
  });
});

describe("normalizeInputs", () => {
  it("clamps and rounds every number to its field", () => {
    const n = normalizeInputs({
      target: 5,
      saved: -1,
      years: 7.6,
      raise: 99,
      inflation: 3.14159,
      tax: 150,
      fee: 0.123,
      exit: -2,
    });
    expect(n).toMatchObject({ target: 1e6, saved: 0, years: 8, raise: 20, inflation: 3.14, tax: 100, fee: 0.12, exit: 0 });
  });

  it("keeps valid booleans, modes and presets, rejects anything else", () => {
    expect(normalizeInputs({ todayPrices: false, returnMode: "simple", instrument: "gold" })).toMatchObject({
      todayPrices: false,
      returnMode: "simple",
      instrument: "gold",
    });
    expect(
      normalizeInputs({ returnMode: "weekly" as never, instrument: "houses" as never, todayPrices: "yes" as never }),
    ).toMatchObject({ returnMode: "compound", instrument: "mutualFund", todayPrices: true });
  });

  it("every limit fits the engine", () => {
    for (const edge of ["min", "max"] as const) {
      const i = normalizeInputs(
        Object.fromEntries(Object.entries(LIMITS).map(([k, v]) => [k, v[edge] === 0 && k === "target" ? 1e6 : v[edge]])),
      );
      expect(() => planSavings(toPlanInput(i))).not.toThrow();
    }
  });
});

describe("isValid", () => {
  it("checks ranges and whole years", () => {
    expect(isValid("target", 1e6)).toBe(true);
    expect(isValid("target", 999_999)).toBe(false);
    expect(isValid("target", 1e12 + 1)).toBe(false);
    expect(isValid("years", 20)).toBe(true);
    expect(isValid("years", 2.5)).toBe(false);
    expect(isValid("saved", 0)).toBe(true);
    expect(isValid("tax", 100)).toBe(true);
    expect(isValid("fee", 5.01)).toBe(false);
    expect(isValid("rate", NaN)).toBe(false);
  });
});

describe("presets", () => {
  it("fill tax and exit cost", () => {
    for (const p of INSTRUMENTS.filter((i) => i.id !== "custom")) {
      expect(withInstrument(DEFAULT_INPUTS, p.id)).toMatchObject({ instrument: p.id, tax: p.tax, exit: p.exit });
    }
    expect(withInstrument(DEFAULT_INPUTS, "deposit")).toMatchObject({ tax: 20, exit: 0, rate: DEFAULT_INPUTS.rate });
  });

  it("Custom keeps the current costs", () => {
    const deposit = withInstrument(DEFAULT_INPUTS, "deposit");
    expect(withInstrument(deposit, "custom")).toMatchObject({ instrument: "custom", tax: 20 });
  });

  it("editing a cost by hand shows Custom, and the preset returns when the costs match it again", () => {
    const deposit = withInstrument(DEFAULT_INPUTS, "deposit");
    expect(shownInstrument(deposit)).toBe("deposit");
    const typedTwo = withCost(deposit, { tax: 2 }); // first key of "20", typed live
    expect(shownInstrument(typedTwo)).toBe("custom");
    expect(shownInstrument(withCost(typedTwo, { tax: 20 }))).toBe("deposit");
    expect(shownInstrument(withCost(withInstrument(DEFAULT_INPUTS, "stocks"), { exit: 0.5 }))).toBe("custom");
    expect(shownInstrument(withInstrument(DEFAULT_INPUTS, "custom"))).toBe("custom");
  });
});
