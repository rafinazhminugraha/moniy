import { parseAmount } from "./format";

/** User-facing inputs of the savings calculator. */
export interface SavingsInputs {
  /** Rupiah, whole number. */
  target: number;
  /** Annual return in percent, up to two decimals. */
  rate: number;
  /** Whole years. */
  years: number;
}

export const DEFAULT_INPUTS: SavingsInputs = { target: 24e9, rate: 6.2, years: 20 };

export const LIMITS = {
  /** Target in rupiah: typed in billions, from 0.001B (1M) to 1,000B (1T). */
  target: { min: 1e6, max: 1e12 },
  /** Annual return in percent; the slider moves in 0.1 steps, typing allows 0.01. */
  rate: { min: 0, max: 20, step: 0.1 },
  years: { min: 1, max: 50 },
} as const;

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

export const isValidTarget = (v: number): boolean =>
  Number.isFinite(v) && v >= LIMITS.target.min && v <= LIMITS.target.max;

export const isValidRate = (v: number): boolean =>
  Number.isFinite(v) && v >= LIMITS.rate.min && v <= LIMITS.rate.max;

export const isValidYears = (v: number): boolean =>
  Number.isInteger(v) && v >= LIMITS.years.min && v <= LIMITS.years.max;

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
        ? Math.round(clamp(rate, LIMITS.rate.min, LIMITS.rate.max) * 100) / 100
        : DEFAULT_INPUTS.rate,
    years:
      years !== undefined && Number.isFinite(years)
        ? Math.round(clamp(years, LIMITS.years.min, LIMITS.years.max))
        : DEFAULT_INPUTS.years,
  };
}

// ---------- Links ----------
// Values in the query string are read once on load, so links shared earlier keep working:
// short keys (/?t=4B&r=16.1&y=20) and the original long keys (target/rate/years/view).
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
