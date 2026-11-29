import { describe, expect, it } from "vitest";
import { TARGET_SLIDER, sliderToTarget, targetToSlider, valueAxis, yearTicks } from "./scales";

describe("target slider", () => {
  it("covers the full range with round values", () => {
    expect(sliderToTarget(0)).toBe(TARGET_SLIDER.min);
    expect(sliderToTarget(TARGET_SLIDER.steps)).toBe(TARGET_SLIDER.max);
    for (let s = 0; s <= TARGET_SLIDER.steps; s++) {
      const v = sliderToTarget(s);
      expect(Number.isInteger(v)).toBe(true);
    }
  });

  it("is monotonic and maps back to a nearby position", () => {
    let prev = 0;
    for (let s = 0; s <= TARGET_SLIDER.steps; s++) {
      const v = sliderToTarget(s);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
      expect(Math.abs(targetToSlider(v) - s)).toBeLessThanOrEqual(25);
    }
  });

  it("clamps targets outside the slider range", () => {
    expect(targetToSlider(1)).toBe(0);
    expect(targetToSlider(1e15)).toBe(TARGET_SLIDER.steps);
  });
});

describe("chart axes", () => {
  it("builds a value axis that covers the max", () => {
    const axis = valueAxis(24e9, 4);
    expect(axis.max).toBeGreaterThanOrEqual(24e9);
    expect(axis.ticks[0]).toBe(0);
    expect(axis.ticks[axis.ticks.length - 1]).toBe(axis.max);
  });

  it("year ticks always include 0 and the last year, ascending", () => {
    for (let years = 1; years <= 50; years++) {
      for (const count of [4, 5]) {
        const ticks = yearTicks(years, count);
        expect(ticks[0]).toBe(0);
        expect(ticks[ticks.length - 1]).toBe(years);
        for (let i = 1; i < ticks.length; i++) expect(ticks[i]).toBeGreaterThan(ticks[i - 1] ?? -1);
      }
    }
  });
});
