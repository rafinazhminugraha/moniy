import { useCallback, useEffect, useMemo, useState } from "react";
import { AmountInput } from "../components/AmountInput";
import { DataTable } from "../components/DataTable";
import { SavingsChart } from "../components/SavingsChart";
import { ShareButton } from "../components/ShareButton";
import { Readout, SliderField } from "../components/SliderField";
import { ViewToggle, type ViewOption } from "../components/ViewToggle";
import { planSavings } from "../lib/finance";
import { formatPercent, formatRupiah } from "../lib/format";
import {
  LIMITS,
  buildShareUrl,
  hasInputParams,
  isValidTarget,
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

export function SavingsCalculator() {
  // Read a shared link once on load, then keep the address bar clean.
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

  const getShareUrl = useCallback(
    () => buildShareUrl(window.location.origin + window.location.pathname, inputs),
    [inputs],
  );

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Savings calculator</h1>
          <p>How much you need to save each month to reach your goal</p>
        </div>
        <ShareButton getUrl={getShareUrl} />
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
              min={0}
              max={TARGET_SLIDER.steps}
              step={1}
              value={targetToSlider(inputs.target)}
              valueText={formatRupiah(inputs.target)}
              onChange={(pos) => update({ target: sliderToTarget(pos) })}
              display={(labelId) => (
                <AmountInput
                  value={inputs.target}
                  isValid={isValidTarget}
                  onCommit={(target) => update({ target })}
                  labelledBy={labelId}
                  hint="Type an amount, e.g. 24B, 500M, 1.5B (min 100K, max 1,000T)"
                />
              )}
            />
            <SliderField
              label="Annual return"
              min={LIMITS.rate.min}
              max={LIMITS.rate.max}
              step={LIMITS.rate.step}
              value={inputs.rate}
              onChange={(rate) => update({ rate })}
              display={<Readout>{formatPercent(inputs.rate)}</Readout>}
            />
            <SliderField
              label="Investment period"
              min={LIMITS.years.min}
              max={LIMITS.years.max}
              step={1}
              value={inputs.years}
              valueText={yearsLabel(inputs.years)}
              onChange={(years) => update({ years })}
              display={<Readout>{yearsLabel(inputs.years)}</Readout>}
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
