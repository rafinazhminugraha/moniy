import { describe, expect, it } from "vitest";
import { BILLION_UNITS, PERCENT_UNITS, YEAR_UNITS, parseNumber, parseWithUnit } from "./numberInput";

describe("parseNumber", () => {
  it.each([
    ["24", 24],
    ["  24  ", 24],
    ["24.5", 24.5],
    ["0.001", 0.001],
    [".5", 0.5],
    ["24.", 24],
    ["24,5", 24.5],
    ["6,25", 6.25],
    ["1,000", 1000],
    ["1,000.5", 1000.5],
    ["12,345,678", 12345678],
    ["007", 7],
  ])("%s -> %d", (input, expected) => {
    expect(parseNumber(input)).toBe(expected);
  });

  it.each(["", " ", ".", ",", "-5", "+5", "abc", "2 4", "1.2.3", "1,2,3", "1,5.5", "1.000,5", "24,", "1,0000", "5e3", "Infinity", "0x10"])(
    "rejects %j",
    (input) => {
      expect(parseNumber(input)).toBeNaN();
    },
  );
});

describe("parseWithUnit", () => {
  it.each([
    ["24", 24],
    ["24b", 24],
    ["24 B", 24],
    ["24bn", 24],
    ["24 billion", 24],
    ["500m", 0.5],
    ["750 million", 0.75],
    ["1.5T", 1500],
    ["Rp 24", 24],
    ["IDR 24 B", 24],
    ["24,5", 24.5],
  ])("billions: %s -> %d", (input, expected) => {
    expect(parseWithUnit(input, BILLION_UNITS)).toBeCloseTo(expected, 12);
  });

  it.each([
    ["6.2", 6.2],
    ["6.2%", 6.2],
    ["6,25 %", 6.25],
  ])("percent: %s -> %d", (input, expected) => {
    expect(parseWithUnit(input, PERCENT_UNITS)).toBe(expected);
  });

  it.each([
    ["20", 20],
    ["20y", 20],
    ["20 yrs", 20],
    ["1 year", 1],
  ])("years: %s -> %d", (input, expected) => {
    expect(parseWithUnit(input, YEAR_UNITS)).toBe(expected);
  });

  it.each([
    ["24 x", BILLION_UNITS],
    ["24%", BILLION_UNITS],
    ["b", BILLION_UNITS],
    ["6 b", PERCENT_UNITS],
    ["20 months", YEAR_UNITS],
    ["toString", BILLION_UNITS],
    ["24constructor", BILLION_UNITS],
  ])("rejects %s", (input, units) => {
    expect(parseWithUnit(input, units)).toBeNaN();
  });
});
