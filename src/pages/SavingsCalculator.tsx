import { useCallback, useEffect, useMemo, useState } from "react";
import { DataTable } from "../components/DataTable";
import { SavingsChart } from "../components/SavingsChart";
import { SliderField } from "../components/SliderField";
import { ViewToggle, type ViewOption } from "../components/ViewToggle";
import { planSavings } from "../lib/finance";
import { formatBillions, formatPercent, formatRate, formatRupiah } from "../lib/format";
import { BILLION_UNITS, PERCENT_UNITS, YEAR_UNITS, parseWithUnit } from "../lib/numberInput";
import {
  LIMITS,
  hasInputParams,
  isValidRate,
  isValidTarget,
  isValidYears,
  normalizeInputs,
  readInputsFromSearch,
  stripInputParams,
  type SavingsInputs,
} from "../lib/savingsInputs";
import { TARGET_SLIDER, sliderToTarget, targetToSlider } from "../lib/scales";
import "./SavingsCalculator.css";

type View = "chart" | "table";
const VIEW_OPTIONS: ReadonlyArray<ViewOption<View>> = [
  { value: "chart", label: "Chart" },
  { value: "table", label: "Table" },
];

const yearsLabel = (n: number) => `${n} ${n === 1 ? "yr" : "yrs"}`;

// Typed boxes: the unit is shown next to the box, so people type only the number.
const TARGET_SCALE = {
  min: 0,
  max: TARGET_SLIDER.steps,
  step: 1,
  toPosition: targetToSlider,
  fromPosition: sliderToTarget,
};
const parseTarget = (text: string) => Math.round(parseWithUnit(text, BILLION_UNITS) * 1e9);
const parseRate = (text: string) => parseWithUnit(text, PERCENT_UNITS);
const parseYears = (text: string) => parseWithUnit(text, YEAR_UNITS);
const formatYears = (n: number) => String(n);

export function SavingsCalculator() {
  // Read values from a previously shared link once on load, then keep the address bar clean.
  const [inputs, setInputs] = useState<SavingsInputs>(() => readInputsFromSearch(window.location.search));
  const [view, setView] = useState<View>("chart");

  useEffect(() => {
    const { pathname, search, hash } = window.location;
    if (hasInputParams(search)) window.history.replaceState(null, "", pathname + stripInputParams(search) + hash);
  }, []);

  const update = useCallback(
    (patch: Partial<SavingsInputs>) => setInputs((prev) => normalizeInputs({ ...prev, ...patch })),
    [],
  );

  const plan = useMemo(
    () => planSavings({ target: inputs.target, annualRatePct: inputs.rate, years: inputs.years }),
    [inputs],
  );

  return (
    <>
      <header className="page-header">
        <h1>Savings calculator</h1>
        <p>How much you need to save each month to reach your goal</p>
      </header>

      <main className="card">
        <section className="card-view" aria-label={view === "chart" ? "Growth chart" : "Yearly breakdown"}>
          {view === "chart" ? (
            <SavingsChart plan={plan} years={inputs.years} target={inputs.target} />
          ) : (
            <DataTable plan={plan} years={inputs.years} />
          )}
        </section>

        <section className="card-section result">
          <div className="hero" aria-live="polite">
            <div className="hero-label">Required monthly savings</div>
            <div className="hero-value">
              {formatRupiah(plan.monthly)}
              <small>/ month</small>
            </div>
          </div>
          <div className="legend">
            <span className="dashed" style={{ "--dot": "var(--blue)" } as React.CSSProperties}>
              Total contributions
            </span>
            <span style={{ "--dot": "var(--green)" } as React.CSSProperties}>Total balance</span>
          </div>
        </section>

        <section className="card-section stats">
          <div className="stat">
            <div className="stat-label">Total contributions</div>
            <div className="stat-value">{formatRupiah(plan.totalPrincipal)}</div>
          </div>
          <div className="stat">
            <div className="stat-label">Total returns</div>
            <div className="stat-value green">{formatRupiah(plan.totalGain)}</div>
          </div>
          <div className="stat">
            <div className="stat-label">Target</div>
            <div className="stat-value">{formatRupiah(inputs.target)}</div>
          </div>
        </section>

        <section className="card-section controls">
          <ViewToggle label="View" options={VIEW_OPTIONS} value={view} onChange={setView} />

          <div className="sliders">
            <SliderField
              label="Target amount (IDR)"
              value={inputs.target}
              onChange={(target) => update({ target })}
              slider={TARGET_SCALE}
              format={formatBillions}
              parse={parseTarget}
              isValid={isValidTarget}
              unit="B"
              inputMode="decimal"
              valueText={formatRupiah(inputs.target)}
              hint="Type the amount in billions of rupiah, for example 24 or 1.5"
              invalidMessage="Enter a number from 0.001 to 1,000 (billion)"
            />
            <SliderField
              label="Annual return"
              value={inputs.rate}
              onChange={(rate) => update({ rate })}
              slider={LIMITS.rate}
              format={formatRate}
              parse={parseRate}
              isValid={isValidRate}
              unit="%"
              inputMode="decimal"
              valueText={formatPercent(inputs.rate)}
              hint="Type the yearly return in percent, for example 6.5"
              invalidMessage="Enter a number from 0 to 20"
            />
            <SliderField
              label="Investment period"
              value={inputs.years}
              onChange={(years) => update({ years })}
              slider={{ ...LIMITS.years, step: 1 }}
              format={formatYears}
              parse={parseYears}
              isValid={isValidYears}
              unit={inputs.years === 1 ? "yr" : "yrs"}
              inputMode="numeric"
              valueText={yearsLabel(inputs.years)}
              hint="Type the number of years, for example 20"
              invalidMessage="Enter a whole number of years from 1 to 50"
            />
          </div>
        </section>
      </main>

      <p className="assumptions">
        Assumes a fixed deposit at the end of each month (rounded up to the nearest rupiah), with the annual return
        split evenly across months (annual / 12) and compounded monthly. Taxes, fees and inflation are not included.
        For illustration only, not financial advice.
      </p>
    </>
  );
}
