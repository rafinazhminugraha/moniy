import { parseAmount } from "./format";

/** User-facing inputs of the savings calculator. */
export interface SavingsInputs {
  /** Rupiah, whole number. */
  target: number;
  /** Annual return in percent, one decimal. */
  rate: number;
  /** Whole years. */
  years: number;
}

export const DEFAULT_INPUTS: SavingsInputs = { target: 24e9, rate: 6.2, years: 20 };

export const LIMITS = {
  /** Range accepted when typing the target (100K .. 1,000T). */
  target: { min: 1e5, max: 1e15 },
  rate: { min: 0, max: 20, step: 0.1 },
  years: { min: 1, max: 50 },
} as const;

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

export const isValidTarget = (v: number): boolean =>
  Number.isFinite(v) && v >= LIMITS.target.min && v <= LIMITS.target.max;

/** Clamps and rounds every field; anything missing or non-numeric falls back to the default. */
export function normalizeInputs(raw: Partial<Record<keyof SavingsInputs, number>>): SavingsInputs {
  const target = raw.target;
  const rate = raw.rate;
  const years = raw.years;
  return {
    target:
      target !== undefined && Number.isFinite(target)
        ? Math.round(clamp(target, LIMITS.target.min, LIMITS.target.max))
        : DEFAULT_INPUTS.target,
    rate:
      rate !== undefined && Number.isFinite(rate)
        ? Math.round(clamp(rate, LIMITS.rate.min, LIMITS.rate.max) * 10) / 10
        : DEFAULT_INPUTS.rate,
    years:
      years !== undefined && Number.isFinite(years)
        ? Math.round(clamp(years, LIMITS.years.min, LIMITS.years.max))
        : DEFAULT_INPUTS.years,
  };
}

// ---------- Share links ----------
// Short keys keep links readable: /?t=4B&r=16.1&y=20
// The long keys (target/rate/years/view) are still read so older links keep working.
const KEYS = { target: ["t", "target"], rate: ["r", "rate"], years: ["y", "years"] } as const;
const ALL_KEYS = ["t", "target", "r", "rate", "y", "years", "view"];

function firstParam(params: URLSearchParams, keys: readonly string[]): string | null {
  for (const key of keys) {
    const value = params.get(key);
    if (value !== null && value.trim() !== "") return value;
  }
  return null;
}

export function readInputsFromSearch(search: string): SavingsInputs {
  const params = new URLSearchParams(search);
  const t = firstParam(params, KEYS.target);
  const r = firstParam(params, KEYS.rate);
  const y = firstParam(params, KEYS.years);
  const target = t === null ? undefined : parseAmount(t);
  return normalizeInputs({
    target: target !== undefined && isValidTarget(target) ? target : undefined,
    rate: r === null ? undefined : Number(r),
    years: y === null ? undefined : Number(y),
  });
}

/** True when the query string carries any calculator parameter. */
export const hasInputParams = (search: string): boolean => {
  const params = new URLSearchParams(search);
  return ALL_KEYS.some((k) => params.has(k));
};

/** Removes calculator parameters from a query string, keeping anything else (e.g. utm_*). */
export function stripInputParams(search: string): string {
  const params = new URLSearchParams(search);
  for (const key of ALL_KEYS) params.delete(key);
  const rest = params.toString();
  return rest ? `?${rest}` : "";
}

const URL_UNITS: ReadonlyArray<readonly [number, string]> = [
  [1e12, "T"],
  [1e9, "B"],
  [1e6, "M"],
  [1e3, "K"],
];

/** 4000000000 -> "4B", 1500000000 -> "1.5B", 500000000 -> "500M"; falls back to plain digits if not exact. */
export function encodeTarget(target: number): string {
  const whole = Math.round(target);
  for (const [size, unit] of URL_UNITS) {
    if (whole < size) continue;
    const candidate = `${Math.round((whole / size) * 100) / 100}${unit}`;
    if (parseAmount(candidate) === whole) return candidate;
  }
  return String(whole);
}

export function buildShareUrl(base: string, inputs: SavingsInputs): string {
  const params = new URLSearchParams({
    t: encodeTarget(inputs.target),
    r: String(inputs.rate),
    y: String(inputs.years),
  });
  return `${base}?${params.toString()}`;
}
