/**
 * Parsing for the typed number fields. The field shows its unit next to the box, so people type
 * only the number; a unit they type anyway is accepted when the field knows it.
 */

/**
 * Parses a plain number typed by a person. Returns NaN when it is not a clear number.
 *
 * - "24", "24.5", ".5", "24." (a dot is the decimal point)
 * - "24,5" and "24,75" (a comma followed by 1-2 digits is a decimal comma, as phone keypads in
 *   many locales, Indonesian included, show it)
 * - "1,000" and "1,000.5" (a comma followed by groups of 3 digits groups thousands)
 * Signs, letters, spaces inside the number and mixed or repeated separators are rejected.
 */
export function parseNumber(text: string): number {
  const s = text.trim();
  if (/^\d+(\.\d*)?$/.test(s) || /^\.\d+$/.test(s)) return Number(s);
  if (/^\d+,\d{1,2}$/.test(s)) return Number(s.replace(",", "."));
  if (/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(s)) return Number(s.replace(/,/g, ""));
  return NaN;
}

/** Unit words a field accepts after the number, each with its multiplier into the field's own unit. */
export type UnitAliases = Readonly<Record<string, number>>;

/**
 * Parses a number with an optional unit after it ("24", "24 B", "500m" in a field counted in
 * billions). Spaces and letter case do not matter, and an "Rp" or "IDR" prefix is ignored.
 * A unit the field does not list makes the whole input invalid (NaN).
 */
export function parseWithUnit(text: string, units: UnitAliases): number {
  const s = text.trim().toLowerCase().replace(/^(rp\.?|idr)\s*/, "");
  const match = /^(.*?)\s*([a-z%]*)$/.exec(s);
  if (!match) return NaN;
  const [, num = "", unit = ""] = match;
  if (unit && !Object.hasOwn(units, unit)) return NaN;
  const value = parseNumber(num);
  return unit ? value * (units[unit] ?? NaN) : value;
}

/** Target amount, counted in billions. */
export const BILLION_UNITS: UnitAliases = {
  b: 1,
  bn: 1,
  billion: 1,
  m: 1e-3,
  mn: 1e-3,
  million: 1e-3,
  k: 1e-6,
  t: 1e3,
  tn: 1e3,
  trillion: 1e3,
};

export const PERCENT_UNITS: UnitAliases = { "%": 1 };

export const YEAR_UNITS: UnitAliases = { y: 1, yr: 1, yrs: 1, year: 1, years: 1 };
