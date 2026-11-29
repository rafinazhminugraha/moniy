import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { SavingsPlan } from "../lib/finance";
import { formatRupiah, formatShort } from "../lib/format";
import { valueAxis, yearTicks } from "../lib/scales";
import { useElementSize } from "../hooks/useElementSize";
import "./SavingsChart.css";

interface Props {
  plan: SavingsPlan;
  years: number;
  /** Divides each value by inflation up to its month, so amounts read in today's money. */
  inflationPct: number;
  todayMoney: boolean;
}

const PAD = { right: 14, top: 12, bottom: 28 };
/** Rough width of one axis-label character at 12px, used to size the left gutter. */
const CHAR_WIDTH = 7;
const NARROW = 420;

export function SavingsChart({ plan, years, inflationPct, todayMoney }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const { width, height } = useElementSize(boxRef);
  const [hoverYear, setHoverYear] = useState<number | null>(null);

  // Touch: pointerleave fires right after a tap, so the tooltip stays until a tap elsewhere.
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setHoverYear(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  /** Deposits (with what was already saved), net returns and balance per month, in the chosen money. */
  const series = useMemo(() => {
    const deflate = (month: number) => (todayMoney ? Math.pow(1 + inflationPct / 100, month / 12) : 1);
    const points = plan.points.map((p) => {
      const d = deflate(p.month);
      const deposited = (plan.saved + p.deposited) / d;
      const balance = p.balance / d;
      return { month: p.month, deposited, balance, returns: balance - deposited };
    });
    return { points, goal: plan.goal / deflate(plan.months) };
  }, [plan, inflationPct, todayMoney]);

  const geo = useMemo(() => {
    if (!width || !height) return null;
    const narrow = width < NARROW;
    const top = Math.max(series.goal, ...series.points.map((p) => p.balance));
    const axis = valueAxis(top, narrow ? 3 : 4);
    const labels = axis.ticks.map((v) => formatShort(v));
    const left = Math.max(...labels.map((l) => l.length)) * CHAR_WIDTH + 10;
    const innerW = Math.max(1, width - left - PAD.right);
    const innerH = Math.max(1, height - PAD.top - PAD.bottom);
    const n = plan.months;
    const x = (month: number) => left + (month / n) * innerW;
    const y = (value: number) => PAD.top + innerH - (Math.max(0, value) / axis.max) * innerH;
    const line = (key: "deposited" | "balance") =>
      series.points.map((p, i) => `${i ? "L" : "M"}${x(p.month).toFixed(1)},${y(p[key]).toFixed(1)}`).join("");
    const base = `L${x(n).toFixed(1)},${y(0).toFixed(1)}L${x(0).toFixed(1)},${y(0).toFixed(1)}Z`;
    return {
      left,
      innerW,
      innerH,
      x,
      y,
      axis,
      labels,
      xTicks: yearTicks(years, narrow ? 4 : 5),
      depositedLine: line("deposited"),
      balanceLine: line("balance"),
      base,
    };
  }, [width, height, series, plan.months, years]);

  const pickYear = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!geo || !boxRef.current) return;
    const rect = boxRef.current.getBoundingClientRect();
    const frac = Math.min(Math.max((e.clientX - rect.left - geo.left) / geo.innerW, 0), 1);
    setHoverYear(Math.round(frac * years));
  };

  const activeYear = hoverYear !== null && hoverYear <= years ? hoverYear : null;
  const active = activeYear !== null ? series.points[activeYear * 12] : undefined;
  const last = series.points[plan.months];
  const money = todayMoney ? " in today's money" : "";

  return (
    <div
      ref={boxRef}
      className="chart"
      onPointerMove={pickYear}
      onPointerDown={pickYear}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") setHoverYear(null);
      }}
    >
      {geo && last && (
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Chart${money}: after ${years} ${years === 1 ? "year" : "years"}, total deposited ${formatRupiah(last.deposited)} and balance ${formatRupiah(last.balance)}; goal ${formatRupiah(series.goal)}.`}
        >
          {geo.axis.ticks.map((v, i) => (
            <g key={v}>
              <line className="grid" x1={geo.left} x2={width - PAD.right} y1={geo.y(v)} y2={geo.y(v)} />
              <text x={geo.left - 10} y={geo.y(v) + 4} textAnchor="end">
                {geo.labels[i]}
              </text>
            </g>
          ))}
          {geo.xTicks.map((yr) => (
            <text
              key={yr}
              x={geo.x(yr * 12)}
              y={height - 6}
              textAnchor={yr === 0 ? "start" : yr === years ? "end" : "middle"}
            >
              {yr === 0 ? "0" : `${yr}y`}
            </text>
          ))}

          <path className="area-balance" d={geo.balanceLine + geo.base} />
          <path className="area-principal" d={geo.depositedLine + geo.base} />
          <line className="goal-line" x1={geo.left} x2={width - PAD.right} y1={geo.y(series.goal)} y2={geo.y(series.goal)} />
          <text className="goal-label" x={geo.left + 6} y={geo.y(series.goal) - 6}>
            Goal
          </text>
          <path className="line-principal" d={geo.depositedLine} />
          <path className="line-balance" d={geo.balanceLine} />
          <circle className="dot-principal" cx={geo.x(plan.months)} cy={geo.y(last.deposited)} r={4} />
          <circle className="dot-balance" cx={geo.x(plan.months)} cy={geo.y(last.balance)} r={5.5} />

          {active && (
            <g aria-hidden="true">
              <line
                className="crosshair"
                x1={geo.x(active.month)}
                x2={geo.x(active.month)}
                y1={PAD.top}
                y2={PAD.top + geo.innerH}
              />
              <circle className="dot-principal ring" cx={geo.x(active.month)} cy={geo.y(active.deposited)} r={4.5} />
              <circle className="dot-balance ring" cx={geo.x(active.month)} cy={geo.y(active.balance)} r={5} />
            </g>
          )}
        </svg>
      )}

      {geo && active && activeYear !== null && (
        <div
          className={`tip ${geo.x(active.month) > width / 2 ? "tip-left" : ""}`}
          style={{ left: geo.x(active.month), top: PAD.top }}
          aria-hidden="true"
        >
          <b>Year {activeYear}</b>
          <div className="row">
            <span>Deposited</span>
            <span>{formatRupiah(active.deposited)}</span>
          </div>
          <div className="row">
            <span>Returns</span>
            <span>{formatRupiah(active.returns)}</span>
          </div>
          <div className="row">
            <span>Balance</span>
            <span>{formatRupiah(active.balance)}</span>
          </div>
          {todayMoney && <div className="tip-note">In today's money</div>}
        </div>
      )}
    </div>
  );
}
