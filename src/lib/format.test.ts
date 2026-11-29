import { describe, expect, it } from "vitest";
import { formatBillions, formatMoneyWords, formatPercent, formatRupiah, formatShort, parseAmount, toInt } from "./format";

describe("parseAmount", () => {
  it.each([
    ["24B", 24e9],
    ["24 B", 24e9],
    ["24bn", 24e9],
    ["24 billion", 24e9],
    ["1.5B", 1.5e9],
    ["1.25T", 1.25e12],
    ["24.57B", 24.57e9],
    ["1.1B", 1.1e9],
    ["1.234M", 1_234_000],
    ["500M", 5e8],
    ["500 million", 5e8],
    ["2.5mn", 2.5e6],
    ["750k", 7.5e5],
    ["750 thousand", 7.5e5],
    ["1,500M", 1.5e9],
    ["24,000,000", 24e6],
    ["24,000,000.40", 24e6],
    ["24.000.000", 24e6],
    ["750000000", 7.5e8],
    ["Rp 750,000,000", 7.5e8],
    ["IDR 24B", 24e9],
    ["rp.24B", 24e9],
  ])("%s -> %d", (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });

  it.each(["", "abc", "B", "1,2,3B", "1.2,3B", "1,5B", "24,00,000", "-5B", "5BB", "24.000.000.5", "1.2.3"])(
    "rejects %s",
    (input) => {
      expect(parseAmount(input)).toBeNaN();
    },
  );

  it("always returns whole numbers", () => {
    expect(Number.isInteger(parseAmount("1.1B"))).toBe(true);
    expect(Number.isInteger(parseAmount("3.333333M"))).toBe(true);
  });
});

describe("formatting", () => {
  it("formats rupiah with English grouping", () => {
    expect(formatRupiah(24e9)).toBe("Rp 24,000,000,000");
    expect(formatRupiah(50724054.6)).toBe("Rp 50,724,055");
  });

  it("never prints negative zero", () => {
    expect(formatRupiah(-0.2)).toBe("Rp 0");
    expect(Object.is(toInt(-0.4), -0)).toBe(false);
  });

  it("formats short amounts", () => {
    expect(formatShort(24e9)).toBe("24B");
    expect(formatShort(1.5e6)).toBe("1.5M");
    expect(formatShort(24.567e9, 2)).toBe("24.57B");
    expect(formatShort(2e12)).toBe("2T");
    expect(formatShort(750e3)).toBe("750K");
    expect(formatShort(750)).toBe("750");
  });

  it("formats percent", () => {
    expect(formatPercent(6.2)).toBe("6.2%");
    expect(formatPercent(6.25)).toBe("6.25%");
    expect(formatPercent(0)).toBe("0%");
  });

  it("formats money in words", () => {
    const nb = (s: string) => s.replace(/ /g, "\u00a0");
    expect(formatMoneyWords(43_346_669_632)).toBe(nb("Rp 43.35 billion"));
    expect(formatMoneyWords(24e9)).toBe(nb("Rp 24 billion"));
    expect(formatMoneyWords(750e6)).toBe(nb("Rp 750 million"));
    expect(formatMoneyWords(1.5e12)).toBe(nb("Rp 1.5 trillion"));
    expect(formatMoneyWords(950_000)).toBe(nb("Rp 950,000"));
  });

  it("formats billions for the target box", () => {
    expect(formatBillions(24e9)).toBe("24");
    expect(formatBillions(1.5e9)).toBe("1.5");
    expect(formatBillions(24_567_890_123)).toBe("24.568");
    expect(formatBillions(1e6)).toBe("0.001");
    expect(formatBillions(1e12)).toBe("1,000");
  });
});
