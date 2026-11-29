const LOCALE = "en-US";
const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const nf3 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 3 });
const nf2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

/** Rounds to a whole number and turns -0 into 0 (Intl would print "-0"). */
export const toInt = (v: number): number => Math.round(v) || 0;

/** 24000000000 -> "24,000,000,000" */
export const formatNumber = (v: number): string => nf0.format(toInt(v));

/** 24000000000 -> "Rp 24,000,000,000" (amounts are in Indonesian rupiah). */
export const formatRupiah = (v: number): string => `Rp ${formatNumber(v)}`;

/** 6.2 -> "6.2", 6.25 -> "6.25" */
export const formatRate = (v: number): string => nf2.format(v);

/** 6.2 -> "6.2%" */
export const formatPercent = (v: number): string => `${formatRate(v)}%`;

/** Rupiah shown in billions for the typed target box: 24e9 -> "24", 24567890123 -> "24.568", 1e12 -> "1,000". */
export const formatBillions = (v: number): string => nf3.format(v / 1e9);

/**
 * Rupiah in words for sentences: 43346669632 -> "Rp 43.35 billion", 750e6 -> "Rp 750 million".
 * Non-breaking spaces keep the amount on one line.
 */
export function formatMoneyWords(v: number): string {
  const abs = Math.abs(v);
  const words = (n: number, unit: string) => `Rp\u00a0${nf2.format(n)}\u00a0${unit}`;
  if (abs >= 1e12) return words(v / 1e12, "trillion");
  if (abs >= 1e9) return words(v / 1e9, "billion");
  if (abs >= 1e6) return words(v / 1e6, "million");
  return `Rp\u00a0${formatNumber(v)}`;
}

/** Short scale, largest first. */
const SHORT_SCALE: ReadonlyArray<readonly [number, string]> = [
  [1e12, "T"],
  [1e9, "B"],
  [1e6, "M"],
  [1e3, "K"],
];

/** 24000000000 -> "24B", 1500000 -> "1.5M" */
export function formatShort(v: number, decimals: 1 | 2 = 1): string {
  const fmt = decimals === 2 ? nf2 : nf1;
  const abs = Math.abs(v);
  for (const [size, unit] of SHORT_SCALE) {
    if (abs >= size) return `${fmt.format(v / size)}${unit}`;
  }
  return fmt.format(v);
}

export const AMOUNT_UNITS: Readonly<Record<string, number>> = {
  k: 1e3,
  thousand: 1e3,
  m: 1e6,
  mn: 1e6,
  mil: 1e6,
  million: 1e6,
  b: 1e9,
  bn: 1e9,
  billion: 1e9,
  t: 1e12,
  tn: 1e12,
  trillion: 1e12,
};

const AMOUNT_RE = /^(\d[\d.,]*)(k|thousand|million|mil|mn|m|billion|bn|b|trillion|tn|t)?$/;

/**
 * Parses an amount typed by a person. Returns a whole number, or NaN when the input is not understood.
 *
 * Accepts "24B", "24 billion", "500M", "1.5B", "750k", "24,000,000", "Rp 750,000,000", "24000000".
 * Commas group thousands and a dot is the decimal point (English convention). Dot-grouped numbers
 * with two or more groups ("24.000.000") are also accepted, since they cannot be read as decimals.
 */
export function parseAmount(input: string): number {
  const cleaned = input.trim().toLowerCase().replace(/\s+/g, "").replace(/^(rp\.?|idr)/, "");
  const match = AMOUNT_RE.exec(cleaned);
  if (!match) return NaN;
  const body = match[1] ?? "";
  const unit = match[2];

  let value: number;
  if (/^\d+(\.\d+)?$/.test(body)) value = Number(body); // 24 / 1.5
  else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(body)) value = Number(body.replace(/,/g, "")); // 24,000,000(.5)
  else if (/^\d{1,3}(\.\d{3}){2,}$/.test(body)) value = Number(body.replace(/\./g, "")); // 24.000.000
  else return NaN;

  // Round: 1.1 * 1e9 is 1100000000.0000002 in floating point.
  return Math.round(value * (unit ? (AMOUNT_UNITS[unit] ?? 1) : 1));
}
