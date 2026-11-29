import type { ReturnMode, SavingsInput } from "./finance";
import { parseAmount } from "./format";
import { type InstrumentId, instrumentById, isInstrumentId } from "./instruments";

/** Everything the person sets. Percent values are percents (6.2 means 6.2%), money is whole rupiah. */
export interface SavingsInputs {
  target: number;
  /** The goal is in today's prices, so it is raised by inflation. */
  todayPrices: boolean;
  years: number;
  saved: number;
  instrument: InstrumentId;
  rate: number;
  /** Yearly increase of the monthly saving. */
  raise: number;
  inflation: number;
  tax: number;
  fee: number;
  exit: number;
  returnMode: ReturnMode;
}

type NumberField = "target" | "years" | "saved" | "rate" | "raise" | "inflation" | "tax" | "fee" | "exit";

export const DEFAULT_INPUTS: SavingsInputs = {
  target: 24e9,
  todayPrices: true,
  years: 20,
  saved: 0,
  instrument: "mutualFund",
  rate: 6.2,
  raise: 0,
  inflation: 3,
  tax: 0,
  fee: 0,
  exit: 0,
  returnMode: "compound",
};

/** Ranges, slider steps and rounding (decimals kept) for every number. Money is in rupiah. */
export const LIMITS: Readonly<Record<NumberField, { min: number; max: number; step: number; decimals: number }>> = {
  target: { min: 1e6, max: 1e12, step: 1e6, decimals: 0 },
  saved: { min: 0, max: 1e12, step: 1e6, decimals: 0 },
  years: { min: 1, max: 50, step: 1, decimals: 0 },
  rate: { min: 0, max: 20, step: 0.1, decimals: 2 },
  raise: { min: 0, max: 20, step: 0.5, decimals: 2 },
  inflation: { min: 0, max: 10, step: 0.1, decimals: 2 },
  tax: { min: 0, max: 100, step: 0.5, decimals: 2 },
  fee: { min: 0, max: 5, step: 0.05, decimals: 2 },
  exit: { min: 0, max: 10, step: 0.01, decimals: 2 },
};

/** True when a typed value is a number inside the field's range (years must be whole). */
export function isValid(field: NumberField, v: number): boolean {
  const { min, max } = LIMITS[field];
  if (!Number.isFinite(v) || v < min || v > max) return false;
  return field === "years" ? Number.isInteger(v) : true;
}

const roundTo = (v: number, decimals: number) => {
  const f = 10 ** decimals;
  return Math.round(v * f) / f;
};

/** Clamps and rounds every field; anything missing or invalid falls back to the default. */
export function normalizeInputs(raw: Partial<SavingsInputs>): SavingsInputs {
  const out = { ...DEFAULT_INPUTS };
  for (const field of Object.keys(LIMITS) as NumberField[]) {
    const v = raw[field];
    if (typeof v === "number" && Number.isFinite(v)) {
      const { min, max, decimals } = LIMITS[field];
      out[field] = roundTo(Math.min(Math.max(v, min), max), decimals);
    }
  }
  if (typeof raw.todayPrices === "boolean") out.todayPrices = raw.todayPrices;
  if (raw.returnMode === "compound" || raw.returnMode === "simple") out.returnMode = raw.returnMode;
  if (isInstrumentId(raw.instrument)) out.instrument = raw.instrument;
  return out;
}

/** Picks a preset: fills its tax and exit cost. */
export function withInstrument(inputs: SavingsInputs, id: InstrumentId): SavingsInputs {
  if (id === "custom") return { ...inputs, instrument: id };
  const preset = instrumentById(id);
  return { ...inputs, instrument: id, tax: preset.tax, exit: preset.exit };
}

/** Sets tax or exit cost by hand. The chosen preset is kept, so its name returns when the costs match it again. */
export function withCost(inputs: SavingsInputs, patch: Partial<Pick<SavingsInputs, "tax" | "exit">>): SavingsInputs {
  return normalizeInputs({ ...inputs, ...patch });
}

/** The investment to show: the chosen preset, or Custom once its tax or exit cost was changed by hand. */
export function shownInstrument(inputs: SavingsInputs): InstrumentId {
  if (inputs.instrument === "custom") return "custom";
  const preset = instrumentById(inputs.instrument);
  return preset.tax === inputs.tax && preset.exit === inputs.exit ? inputs.instrument : "custom";
}

/** The engine's input. */
export function toPlanInput(i: SavingsInputs): SavingsInput {
  return {
    target: i.target,
    years: i.years,
    saved: i.saved,
    returnPct: i.rate,
    returnMode: i.returnMode,
    raisePct: i.raise,
    todayPrices: i.todayPrices,
    inflationPct: i.inflation,
    taxPct: i.tax,
    feePct: i.fee,
    exitPct: i.exit,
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

/**
 * Reads an old shared link. Those links were made when Moniy used a goal in future money and a
 * simple yearly rate, so they open with that model to show the answer the sender saw.
 */
export function readInputsFromSearch(search: string): SavingsInputs {
  const params = new URLSearchParams(search);
  const t = firstParam(params, KEYS.target);
  const r = firstParam(params, KEYS.rate);
  const y = firstParam(params, KEYS.years);
  if (t === null && r === null && y === null) return { ...DEFAULT_INPUTS };
  const target = t === null ? undefined : parseAmount(t);
  return normalizeInputs({
    target: target !== undefined && isValid("target", target) ? target : undefined,
    rate: r === null ? undefined : Number(r),
    years: y === null ? undefined : Number(y),
    todayPrices: false,
    returnMode: "simple",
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
