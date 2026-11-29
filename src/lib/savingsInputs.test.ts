import { describe, expect, it } from "vitest";
import { parseAmount } from "./format";
import {
  DEFAULT_INPUTS,
  buildShareUrl,
  encodeTarget,
  hasInputParams,
  normalizeInputs,
  readInputsFromSearch,
  stripInputParams,
} from "./savingsInputs";

describe("encodeTarget", () => {
  it.each([
    [4e9, "4B"],
    [1.5e9, "1.5B"],
    [24.57e9, "24.57B"],
    [5e8, "500M"],
    [1.25e12, "1.25T"],
    [1e15, "1000T"],
    [750_000, "750K"],
    [123_456, "123456"],
    [24_567_890_123, "24567890123"],
  ])("%d -> %s", (value, expected) => {
    expect(encodeTarget(value)).toBe(expected);
  });

  it("round-trips through parseAmount", () => {
    for (let i = 0; i < 2000; i++) {
      const v = Math.round(Math.exp(Math.log(1e5) + (Math.log(1e15) - Math.log(1e5)) * (i / 2000)));
      expect(parseAmount(encodeTarget(v))).toBe(v);
    }
  });
});

describe("share links", () => {
  it("builds a short readable link", () => {
    expect(buildShareUrl("https://moniy.vercel.app/", { target: 4e9, rate: 16.1, years: 20 })).toBe(
      "https://moniy.vercel.app/?t=4B&r=16.1&y=20",
    );
  });

  it("reads short and legacy parameters", () => {
    expect(readInputsFromSearch("?t=4B&r=16.1&y=20")).toEqual({ target: 4e9, rate: 16.1, years: 20 });
    expect(readInputsFromSearch("?target=4000000000&rate=16.1&years=20")).toEqual({
      target: 4e9,
      rate: 16.1,
      years: 20,
    });
    expect(readInputsFromSearch("?t=1.5B&r=6.25&y=7")).toEqual({ target: 1.5e9, rate: 6.3, years: 7 });
  });

  it("falls back to defaults on bad or missing values", () => {
    expect(readInputsFromSearch("")).toEqual(DEFAULT_INPUTS);
    expect(readInputsFromSearch("?t=abc&r=x&y=")).toEqual(DEFAULT_INPUTS);
    expect(readInputsFromSearch("?t=5")).toEqual(DEFAULT_INPUTS); // below 100K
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
