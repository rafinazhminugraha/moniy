import { describe, expect, it } from "vitest";
import {
  DEFAULT_INPUTS,
  hasInputParams,
  normalizeInputs,
  readInputsFromSearch,
  stripInputParams,
} from "./savingsInputs";

describe("links", () => {
  it("reads short and legacy parameters", () => {
    expect(readInputsFromSearch("?t=4B&r=16.1&y=20")).toEqual({ target: 4e9, rate: 16.1, years: 20 });
    expect(readInputsFromSearch("?target=4000000000&rate=16.1&years=20")).toEqual({
      target: 4e9,
      rate: 16.1,
      years: 20,
    });
    expect(readInputsFromSearch("?t=1.5B&r=6.25&y=7")).toEqual({ target: 1.5e9, rate: 6.25, years: 7 });
    expect(readInputsFromSearch("?r=6.256")).toEqual({ ...DEFAULT_INPUTS, rate: 6.26 });
  });

  it("falls back to defaults on bad or missing values", () => {
    expect(readInputsFromSearch("")).toEqual(DEFAULT_INPUTS);
    expect(readInputsFromSearch("?t=abc&r=x&y=")).toEqual(DEFAULT_INPUTS);
    expect(readInputsFromSearch("?t=5")).toEqual(DEFAULT_INPUTS); // below the 1M minimum
    expect(readInputsFromSearch("?t=2T")).toEqual(DEFAULT_INPUTS); // above the 1T maximum
  });

  it("clamps out-of-range values", () => {
    expect(readInputsFromSearch("?r=99&y=500")).toEqual({ ...DEFAULT_INPUTS, rate: 20, years: 50 });
    expect(normalizeInputs({ rate: -3, years: 0.2 })).toEqual({ ...DEFAULT_INPUTS, rate: 0, years: 1 });
  });

  it("strips only calculator parameters", () => {
    expect(hasInputParams("?t=4B")).toBe(true);
    expect(hasInputParams("?utm_source=wa")).toBe(false);
    expect(stripInputParams("?t=4B&r=1&y=2&view=table")).toBe("");
    expect(stripInputParams("?t=4B&utm_source=wa")).toBe("?utm_source=wa");
  });
});
