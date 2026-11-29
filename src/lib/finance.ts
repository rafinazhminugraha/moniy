/**
 * Savings plan math.
 *
 * Model: a fixed deposit P at the END of every month (ordinary annuity), with the annual
 * rate split evenly per month (r = annual / 12) and compounded monthly. No tax, fees or inflation.
 *
 *   FV = P * ((1 + r)^n - 1) / r      =>      P = FV * r / ((1 + r)^n - 1)
 *
 * (1 + r)^n - 1 is evaluated as expm1(n * log1p(r)), which stays accurate for very small r.
 */

export interface SavingsInput {
  /** Target amount in rupiah, > 0. */
  target: number;
  /** Annual return in percent, >= 0 (6.2 means 6.2%). */
  annualRatePct: number;
  /** Whole years, >= 1. */
  years: number;
}

export interface MonthPoint {
  /** Months elapsed, 0..months. */
  month: number;
  /** Total deposited so far (exact integer). */
  principal: number;
  /** Balance rounded to whole rupiah. */
  balance: number;
  /** balance - principal, so the three always reconcile exactly. */
  gain: number;
}

export interface SavingsPlan {
  /** Monthly deposit in whole rupiah, rounded UP so the target is always reached. */
  monthly: number;
  months: number;
  /** One point per month, index = month (points[0] is the start). */
  points: MonthPoint[];
  totalPrincipal: number;
  totalGain: number;
  finalBalance: number;
}

/** Exact (unrounded) monthly deposit needed to reach `target` after `months` months. */
export function requiredMonthlyExact(target: number, annualRatePct: number, months: number): number {
  const r = annualRatePct / 100 / 12;
  if (r === 0) return target / months;
  return (target * r) / Math.expm1(months * Math.log1p(r));
}

function simulate(monthly: number, annualRatePct: number, months: number): MonthPoint[] {
  const r = annualRatePct / 100 / 12;
  const points: MonthPoint[] = [{ month: 0, principal: 0, balance: 0, gain: 0 }];
  let balance = 0;
  for (let month = 1; month <= months; month++) {
    balance = balance * (1 + r) + monthly;
    const principal = monthly * month;
    const rounded = Math.round(balance);
    points.push({ month, principal, balance: rounded, gain: rounded - principal });
  }
  return points;
}

export function planSavings({ target, annualRatePct, years }: SavingsInput): SavingsPlan {
  if (!Number.isFinite(target) || target <= 0) throw new RangeError(`target must be > 0, got ${target}`);
  if (!Number.isFinite(annualRatePct) || annualRatePct < 0) {
    throw new RangeError(`annualRatePct must be >= 0, got ${annualRatePct}`);
  }
  if (!Number.isInteger(years) || years < 1) throw new RangeError(`years must be a whole number >= 1, got ${years}`);

  const months = years * 12;
  // The small tolerance keeps float noise (e.g. 100000000.00000001) from adding a rupiah.
  let monthly = Math.max(1, Math.ceil(requiredMonthlyExact(target, annualRatePct, months) - 1e-6));
  let points = simulate(monthly, annualRatePct, months);
  // Guarantee: the final balance never ends below the target (guards the tolerance above).
  while ((points[months]?.balance ?? 0) < target) {
    monthly += 1;
    points = simulate(monthly, annualRatePct, months);
  }

  const end = points[months] as MonthPoint;
  return {
    monthly,
    months,
    points,
    totalPrincipal: end.principal,
    totalGain: end.gain,
    finalBalance: end.balance,
  };
}
