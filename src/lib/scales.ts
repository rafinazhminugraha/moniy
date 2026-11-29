// ---------- Target slider (log scale) ----------
// A linear slider over 10M .. 100B would make small targets impossible to pick.

export const TARGET_SLIDER = { min: 1e7, max: 1e11, steps: 1000 } as const;

/** Rounds to `digits` significant digits: 24371234 -> 24000000. */
export function roundSignificant(v: number, digits = 2): number {
  if (v <= 0) return 0;
  const size = Math.pow(10, Math.floor(Math.log10(v)) - digits + 1);
  return Math.round(v / size) * size;
}

export function sliderToTarget(position: number): number {
  const { min, max, steps } = TARGET_SLIDER;
  return roundSignificant(min * Math.pow(max / min, position / steps));
}

export function targetToSlider(target: number): number {
  const { min, max, steps } = TARGET_SLIDER;
  const clamped = Math.min(Math.max(target, min), max);
  return Math.round((steps * Math.log(clamped / min)) / Math.log(max / min));
}

// ---------- Chart axes ----------

/** A "nice" step (1, 2, 2.5 or 5 times a power of ten) that splits `max` into about `count` parts. */
export function niceStep(max: number, count: number): number {
  const raw = max / count;
  const magnitude = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / magnitude;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * magnitude;
}

export interface ValueAxis {
  max: number;
  step: number;
  ticks: number[];
}

export function valueAxis(maxValue: number, count: number): ValueAxis {
  const safeMax = maxValue > 0 ? maxValue : 1;
  const step = niceStep(safeMax, count);
  const max = Math.ceil(safeMax / step - 1e-9) * step;
  const n = Math.round(max / step);
  const ticks = Array.from({ length: n + 1 }, (_, i) => i * step);
  return { max, step, ticks };
}

/** Year labels for the x axis: always includes 0 and the last year, without crowding the end. */
export function yearTicks(years: number, count: number): number[] {
  const step = Math.max(1, Math.round(niceStep(years, count)));
  const ticks: number[] = [];
  for (let y = 0; y <= years; y += step) ticks.push(y);
  if (ticks[ticks.length - 1] !== years) {
    const last = ticks[ticks.length - 1] ?? 0;
    if (ticks.length > 1 && (years - last) / years < 0.12) ticks.pop();
    ticks.push(years);
  }
  return ticks;
}
