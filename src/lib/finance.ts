/**
 * Savings plan math. The model and its test cases come from
 * docs/research/2026-11-30-calculator-inputs.md (section 6 and 7).
 *
 * Month by month, for k = 1..n (n = 12 x years), with the deposit at the END of the month:
 *
 *   gross_k = B_{k-1} x r            (return earned on last month's balance)
 *   tax_k   = gross_k x t            (final tax withheld from each return payment)
 *   fee_k   = B_{k-1} x f / 12       (yearly fee as a % of the balance, charged monthly)
 *   B_k     = B_{k-1} + gross_k - tax_k - fee_k + d_k,   B_0 = already saved
 *
 * r is the monthly return: (1 + R)^(1/12) - 1 when the yearly return R is compound growth
 * (how fund returns are quoted), or R / 12 when R is a simple yearly rate (deposits, bonds).
 * d_k = P x (1 + g)^floor((k - 1) / 12): the monthly deposit rises by g once a year.
 *
 * The balance needed at the end is the goal (raised by inflation when the goal is in today's
 * prices) divided by (1 - exit cost), so that after the one-time exit cost the goal is left.
 *
 * B_n is linear in P, so P comes from two runs (P = 0 and P = 1) with no iteration:
 *   P = (needed - B_n(P = 0)) / B_n(P = 1, saved = 0), rounded up to the whole rupiah.
 */

export type ReturnMode = "compound" | "simple";

export interface SavingsInput {
  /** Goal in rupiah (in today's prices when todayPrices is on), > 0. */
  target: number;
  /** Whole years to the goal, >= 1. */
  years: number;
  /** Rupiah already saved for this goal, >= 0. */
  saved: number;
  /** Expected yearly return in percent, >= 0 (6.2 means 6.2%). */
  returnPct: number;
  returnMode: ReturnMode;
  /** Yearly increase of the monthly deposit in percent, >= 0. */
  raisePct: number;
  /** When on, the goal is raised by inflation over the years. */
  todayPrices: boolean;
  /** Yearly inflation in percent, >= 0 (used only when todayPrices is on). */
  inflationPct: number;
  /** Tax on each return payment in percent, 0..100. */
  taxPct: number;
  /** Yearly fees as a percent of the balance, 0..12 (charged monthly). */
  feePct: number;
  /** One-time cost on the final balance when cashing out, in percent, 0..<100. */
  exitPct: number;
}

/** Cumulative values at the end of a month, in whole rupiah. saved + deposited + gross - tax - fee = balance. */
export interface MonthPoint {
  month: number;
  /** Deposit made this month. */
  deposit: number;
  /** All deposits so far (not counting what was already saved). */
  deposited: number;
  gross: number;
  tax: number;
  fee: number;
  balance: number;
}

export interface SavingsPlan {
  /** Monthly deposit in the first year, whole rupiah, rounded up. */
  monthly: number;
  /** Monthly deposit in the last year (equals monthly when it does not rise). */
  lastMonthly: number;
  months: number;
  /** Rupiah already saved. */
  saved: number;
  /** The goal in rupiah at the end (after inflation when the goal is in today's prices). */
  goal: number;
  /** Balance needed before the exit cost: goal / (1 - exit). */
  required: number;
  /** What the already-saved money alone grows to by the end. */
  savedGrowsTo: number;
  /** One point per month; points[0] is the start. */
  points: MonthPoint[];
  /** The last point. */
  end: MonthPoint;
  /** Exit cost on the final balance, and what is left after it. */
  exitCost: number;
  keep: number;
  /** Monthly return before tax and fees. */
  monthlyRate: number;
  /** Net growth factor per month: 1 + r(1 - t) - f/12. Below 1 means the balance shrinks between deposits. */
  netMonthlyFactor: number;
  /** Net growth per year after tax and fees, as a fraction (0.05 = 5%). */
  netYearlyGrowth: number;
}

const pct = (v: number) => v / 100;

function check(input: SavingsInput): void {
  const { target, years, saved, returnPct, raisePct, inflationPct, taxPct, feePct, exitPct } = input;
  const finiteNonNeg = (v: number) => Number.isFinite(v) && v >= 0;
  if (!Number.isFinite(target) || target <= 0) throw new RangeError(`target must be > 0, got ${target}`);
  if (!Number.isInteger(years) || years < 1) throw new RangeError(`years must be a whole number >= 1, got ${years}`);
  for (const [name, v] of Object.entries({ saved, returnPct, raisePct, inflationPct, feePct })) {
    if (!finiteNonNeg(v)) throw new RangeError(`${name} must be >= 0, got ${v}`);
  }
  if (!finiteNonNeg(taxPct) || taxPct > 100) throw new RangeError(`taxPct must be 0..100, got ${taxPct}`);
  // Fees up to 12%/yr keep the monthly factor above 0 (1 - 0.12/12 > 0) for any return.
  if (feePct > 12) throw new RangeError(`feePct must be <= 12, got ${feePct}`);
  if (!finiteNonNeg(exitPct) || exitPct >= 100) throw new RangeError(`exitPct must be 0..<100, got ${exitPct}`);
}

export function monthlyRate(returnPct: number, mode: ReturnMode): number {
  const R = pct(returnPct);
  return mode === "simple" ? R / 12 : Math.expm1(Math.log1p(R) / 12);
}

export function planSavings(input: SavingsInput): SavingsPlan {
  check(input);
  const months = input.years * 12;
  const r = monthlyRate(input.returnPct, input.returnMode);
  const t = pct(input.taxPct);
  const f = pct(input.feePct);
  const g = pct(input.raisePct);
  const saved = Math.round(input.saved);
  const goal = input.todayPrices ? input.target * Math.pow(1 + pct(input.inflationPct), input.years) : input.target;
  const required = goal / (1 - pct(input.exitPct));
  const q = 1 + r * (1 - t) - f / 12;

  /** Final balance for a deposit schedule (float, no rounding). */
  const finalBalance = (deposit: (k: number) => number, start: number): number => {
    let b = start;
    for (let k = 1; k <= months; k++) b = b + b * r - b * r * t - (b * f) / 12 + deposit(k);
    return b;
  };
  const growth = (k: number) => Math.pow(1 + g, Math.floor((k - 1) / 12));

  const savedGrowsTo = finalBalance(() => 0, saved);
  const perRupiah = finalBalance(growth, 0);
  const need = required - savedGrowsTo;
  // The tolerance keeps float noise (e.g. 10,000,000.000000002) from adding a rupiah.
  let first = need <= 0 ? 0 : Math.max(1, Math.ceil(need / perRupiah - 1e-6));

  // Deposits are whole rupiah: each year's deposit is rounded up, so rounding never leaves the plan short.
  const depositsFor = (p: number) =>
    Array.from({ length: input.years }, (_, y) => (y === 0 ? p : Math.ceil(p * Math.pow(1 + g, y) - 1e-6)));

  const simulate = (p: number) => {
    const yearly = depositsFor(p);
    const points: MonthPoint[] = [{ month: 0, deposit: 0, deposited: 0, gross: 0, tax: 0, fee: 0, balance: saved }];
    let b = saved;
    let gross = 0;
    let tax = 0;
    let fee = 0;
    let deposited = 0;
    for (let k = 1; k <= months; k++) {
      const d = yearly[Math.floor((k - 1) / 12)] ?? 0;
      const gk = b * r;
      const tk = gk * t;
      const fk = (b * f) / 12;
      b = b + gk - tk - fk + d;
      gross += gk;
      tax += tk;
      fee += fk;
      deposited += d;
      // Whole rupiah that always reconcile; rounding leftovers land in gross, never in tax or fees.
      const balance = Math.round(b);
      const taxR = Math.round(tax);
      const feeR = Math.round(fee);
      points.push({
        month: k,
        deposit: d,
        deposited,
        gross: balance - saved - deposited + taxR + feeR,
        tax: taxR,
        fee: feeR,
        balance,
      });
    }
    return { points, final: b, yearly };
  };

  let run = simulate(first);
  // Guarantee: the final balance never ends below what is needed (within half a rupiah of float noise).
  while (need > 0 && run.final < required - 0.5) {
    first += 1;
    run = simulate(first);
  }
  // And it is the smallest such deposit: rounding each year's deposit up can make one rupiah less enough.
  while (first > 1) {
    const less = simulate(first - 1);
    if (less.final < required - 0.5) break;
    first -= 1;
    run = less;
  }

  const end = run.points[months] as MonthPoint;
  const exitCost = Math.round(end.balance * pct(input.exitPct));
  return {
    monthly: first,
    lastMonthly: run.yearly[input.years - 1] ?? first,
    months,
    saved,
    goal,
    required,
    savedGrowsTo,
    points: run.points,
    end,
    exitCost,
    keep: end.balance - exitCost,
    monthlyRate: r,
    netMonthlyFactor: q,
    netYearlyGrowth: Math.pow(q, 12) - 1,
  };
}
