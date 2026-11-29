import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DataTable } from "../components/DataTable";
import { NumberField } from "../components/NumberField";
import { SelectField } from "../components/SelectField";
import { SavingsChart } from "../components/SavingsChart";
import { SliderField, type TypedNumber } from "../components/SliderField";
import { Switch } from "../components/Switch";
import { LiveStatus } from "../components/LiveStatus";
import { ViewToggle, type ViewOption } from "../components/ViewToggle";
import type { ReturnMode } from "../lib/finance";
import { planSavings } from "../lib/finance";
import { formatBillions, formatMoneyWords, formatPercent, formatRate, formatRupiah } from "../lib/format";
import { INSTRUMENTS, type InstrumentId, instrumentById } from "../lib/instruments";
import { BILLION_UNITS, PERCENT_UNITS, YEAR_UNITS, parseWithUnit } from "../lib/numberInput";
import {
  LIMITS,
  hasInputParams,
  isValid,
  normalizeInputs,
  readInputsFromSearch,
  shownInstrument,
  stripInputParams,
  toPlanInput,
  withCost,
  withInstrument,
  type SavingsInputs,
} from "../lib/savingsInputs";
import { TARGET_SLIDER, sliderToTarget, targetToSlider } from "../lib/scales";
import "./SavingsCalculator.css";

type View = "chart" | "table";
const VIEW_OPTIONS: ReadonlyArray<ViewOption<View>> = [
  { value: "chart", label: "Chart" },
  { value: "table", label: "Table" },
];
const MODE_OPTIONS: ReadonlyArray<ViewOption<ReturnMode>> = [
  { value: "compound", label: "Compound growth" },
  { value: "simple", label: "Simple rate" },
];

const yearsLabel = (n: number) => `${n} ${n === 1 ? "yr" : "yrs"}`;
type PercentField = "rate" | "raise" | "inflation" | "tax" | "fee" | "exit";
const percentRange = (field: PercentField) => `${formatRate(LIMITS[field].min)} to ${formatRate(LIMITS[field].max)}`;
const INSTRUMENT_OPTIONS = INSTRUMENTS.map((i) => ({ value: i.id, label: i.label }));

// Typed boxes: the unit is shown next to the box, so people type only the number.
const billions = (field: "target" | "saved", min: string): TypedNumber => ({
  format: formatBillions,
  parse: (text) => Math.round(parseWithUnit(text, BILLION_UNITS) * 1e9),
  isValid: (v) => isValid(field, v),
  unit: "B",
  inputMode: "decimal",
  hint: "Type the amount in billions of rupiah, for example 24 or 1.5",
  invalidMessage: `Enter a number from ${min} to 1,000 (billion)`,
});
const percent = (field: PercentField, hint: string): TypedNumber => ({
  format: formatRate,
  parse: (text) => parseWithUnit(text, PERCENT_UNITS),
  isValid: (v) => isValid(field, v),
  unit: "%",
  inputMode: "decimal",
  hint,
  invalidMessage: `Enter a number from ${percentRange(field)}`,
});
const TARGET = billions("target", "0.001");
const SAVED = billions("saved", "0");
const RATE = percent("rate", "Type the yearly return in percent, for example 6.5");
const RAISE = percent("raise", "Type how much your monthly saving grows each year, in percent, for example 5");
const INFLATION = percent("inflation", "Type the yearly inflation in percent, for example 3");
const TAX = percent("tax", "Type the tax taken from each return payment, in percent, for example 20");
const FEE = percent("fee", "Type the yearly fees as a percent of your balance, for example 0.5");
const EXIT = percent("exit", "Type the one-time cost when you cash out, in percent, for example 0.1");
const YEARS: Omit<TypedNumber, "unit"> = {
  format: (n) => String(n),
  parse: (text) => parseWithUnit(text, YEAR_UNITS),
  isValid: (v) => isValid("years", v),
  inputMode: "numeric",
  hint: "Type the number of years, for example 20",
  invalidMessage: "Enter a whole number of years from 1 to 50",
};
const TARGET_SCALE = { min: 0, max: TARGET_SLIDER.steps, step: 1, toPosition: targetToSlider, fromPosition: sliderToTarget };

export function SavingsCalculator() {
  // Read values from a previously shared link once on load, then keep the address bar clean.
  const [inputs, setInputs] = useState<SavingsInputs>(() => readInputsFromSearch(window.location.search));
  const [view, setView] = useState<View>("chart");
  const [todayMoney, setTodayMoney] = useState(false);

  useEffect(() => {
    const { pathname, search, hash } = window.location;
    if (hasInputParams(search)) window.history.replaceState(null, "", pathname + stripInputParams(search) + hash);
  }, []);

  const update = useCallback(
    (patch: Partial<SavingsInputs>) => setInputs((prev) => normalizeInputs({ ...prev, ...patch })),
    [],
  );

  const plan = useMemo(() => planSavings(toPlanInput(inputs)), [inputs]);
  const shown = shownInstrument(inputs);
  const instrument = instrumentById(shown);
  const custom = shown === "custom";
  const hasCosts = plan.end.tax > 0 || plan.end.fee > 0;
  const advancedRef = useRef<HTMLDetailsElement>(null);
  const setInstrument = (id: InstrumentId) => {
    setInputs((prev) => withInstrument(prev, id));
    // Custom costs are set in Advanced: open it so the fields are right there.
    if (id === "custom" && advancedRef.current) advancedRef.current.open = true;
  };
  const setCost = (patch: Partial<Pick<SavingsInputs, "tax" | "exit">>) => setInputs((prev) => withCost(prev, patch));

  const goalYear = new Date().getFullYear() + inputs.years;
  const onTrack = plan.monthly === 0;
  // Deposits only rise when there is a later year to rise in.
  const rising = !onTrack && plan.lastMonthly > plan.monthly;
  const showTodayMoney = inputs.todayPrices && todayMoney && view === "chart";
  const notices = [
    plan.netMonthlyFactor < 1 && "Your costs are higher than your return, so your balance shrinks between deposits.",
    inputs.tax >= 100 && inputs.rate > 0 && "All returns go to tax.",
    inputs.todayPrices &&
      inputs.inflation > 0 &&
      plan.netYearlyGrowth * 100 < inputs.inflation &&
      "Your money grows slower than prices, so you are saving more than the goal's value today.",
  ].filter((n): n is string => Boolean(n));

  return (
    <>
      <header className="page-header">
        <h1>Savings calculator</h1>
        <p>How much you need to save each month to reach your goal</p>
      </header>

      <main className="card">
        <section className="card-view" aria-label={view === "chart" ? "Growth chart" : "Yearly breakdown"}>
          <div className="view-toolbar">
            <ViewToggle label="View" hideLabel compact options={VIEW_OPTIONS} value={view} onChange={setView} />
            {inputs.todayPrices && view === "chart" && (
              <Switch inline label="Today's money" checked={todayMoney} onChange={setTodayMoney} />
            )}
          </div>
          {view === "chart" ? (
            <>
              <SavingsChart plan={plan} years={inputs.years} inflationPct={inputs.inflation} todayMoney={showTodayMoney} />
              <div className="legend">
                <span className="dashed" style={{ "--dot": "var(--blue)" } as React.CSSProperties}>
                  Total deposited
                </span>
                <span style={{ "--dot": "var(--green)" } as React.CSSProperties}>Balance</span>
                <span className="dotted" style={{ "--dot": "var(--muted)" } as React.CSSProperties}>
                  Goal
                </span>
              </div>
            </>
          ) : (
            <DataTable
              plan={plan}
              years={inputs.years}
              showMonthly={rising}
              todayInflationPct={inputs.todayPrices ? inputs.inflation : null}
              exitPct={inputs.exit}
            />
          )}
        </section>

        <section className="card-section result">
          <LiveStatus
            text={
              onTrack
                ? "You're already on track."
                : `${rising ? "Start by saving" : "Save"} ${formatRupiah(plan.monthly)} a month.`
            }
          />
          <div className="hero">
            <div className="hero-label">
              {onTrack ? "You're already on track" : rising ? "Start by saving" : "Save every month"}
            </div>
            <div className="hero-value">
              {formatRupiah(plan.monthly)}
              <small>/ month</small>
            </div>
            {onTrack && (
              <p className="hero-sub">
                {formatMoneyWords(plan.saved)} already saved grows to {formatMoneyWords(plan.savedGrowsTo)} by {goalYear}.
              </p>
            )}
            {rising && (
              <p className="hero-sub">
                Then {formatPercent(inputs.raise)} more each year, up to {formatRupiah(plan.lastMonthly)} a month in year{" "}
                {inputs.years}.
              </p>
            )}
            {inputs.todayPrices && (
              <p className="hero-sub">
                Your goal in {goalYear} money: {formatMoneyWords(plan.goal)}
              </p>
            )}
            {inputs.exit > 0 && !onTrack && (
              <p className="hero-sub">
                Covers a {formatPercent(inputs.exit)} cost when you cash out, so you keep {formatMoneyWords(plan.keep)}.
              </p>
            )}
          </div>
          {notices.map((n) => (
            <p key={n} className="notice">
              {n}
            </p>
          ))}
        </section>

        <section className="card-section stats">
          <div className="stat">
            <div className="stat-label">Total deposited</div>
            <div className="stat-value">{formatRupiah(plan.saved + plan.end.deposited)}</div>
          </div>
          <div className="stat">
            <div className="stat-label">{hasCosts ? "Returns after tax and fees" : "Total returns"}</div>
            <div className="stat-value green">{formatRupiah(plan.end.balance - plan.saved - plan.end.deposited)}</div>
          </div>
          {plan.end.tax > 0 && (
            <div className="stat">
              <div className="stat-label">Tax paid</div>
              <div className="stat-value">{formatRupiah(plan.end.tax)}</div>
            </div>
          )}
          {plan.end.fee > 0 && (
            <div className="stat">
              <div className="stat-label">Fees paid</div>
              <div className="stat-value">{formatRupiah(plan.end.fee)}</div>
            </div>
          )}
          <div className="stat">
            <div className="stat-label">Balance in {goalYear}</div>
            <div className="stat-value">{formatRupiah(plan.end.balance)}</div>
          </div>
        </section>

        <section className="card-section controls" aria-label="Your plan">
          <div className="fields">
            <SliderField
              {...TARGET}
              label="Goal amount (IDR)"
              value={inputs.target}
              onChange={(target) => update({ target })}
              slider={TARGET_SCALE}
              valueText={formatRupiah(inputs.target)}
              help={`= ${formatRupiah(inputs.target)}${inputs.todayPrices ? " in today's prices" : ` in ${goalYear}`}`}
            >
              <Switch
                label="Goal is in today's prices"
                checked={inputs.todayPrices}
                onChange={(todayPrices) => update({ todayPrices })}
                help={
                  inputs.todayPrices
                    ? `We raise your goal by inflation (${formatPercent(inputs.inflation)} a year) so it buys what ${formatMoneyWords(inputs.target)} buys today.`
                    : `Your goal is the exact amount you need in ${goalYear}.`
                }
              />
            </SliderField>
            <SliderField
              {...YEARS}
              label="Years to goal"
              value={inputs.years}
              onChange={(years) => update({ years })}
              slider={LIMITS.years}
              unit={inputs.years === 1 ? "yr" : "yrs"}
              valueText={yearsLabel(inputs.years)}
              help={`When you need the money: ${goalYear}.`}
            />
            <NumberField
              {...SAVED}
              label="Already saved (IDR)"
              value={inputs.saved}
              onChange={(saved) => update({ saved })}
              help={
                inputs.saved > 0
                  ? `= ${formatRupiah(inputs.saved)}. Money you've already put aside for this goal.`
                  : "Money you've already put aside for this goal."
              }
            />
            <SliderField
              {...RAISE}
              label="Yearly increase in saving"
              value={inputs.raise}
              onChange={(raise) => update({ raise })}
              slider={LIMITS.raise}
              valueText={formatPercent(inputs.raise)}
              help="Raise your monthly saving once a year, for example when your salary goes up."
            />
            <SelectField
                label="Where you'll invest"
                value={shown}
                options={INSTRUMENT_OPTIONS}
                onChange={setInstrument}
                help={
                  custom
                    ? `Your own tax ${formatPercent(inputs.tax)} and exit cost ${formatPercent(inputs.exit)}; change them under Advanced.`
                    : instrument.note
                }
              />
            <SliderField
              {...RATE}
              label="Expected return"
              value={inputs.rate}
              onChange={(rate) => update({ rate })}
              slider={LIMITS.rate}
              valueText={`${formatPercent(inputs.rate)} a year`}
              help="Average yearly growth. For a mutual fund, use its annualized return; it already includes the fund's fees."
            />
          </div>

          <details className="advanced" ref={advancedRef}>
            <summary>Advanced</summary>
            <div className="fields">
              <NumberField
                {...INFLATION}
                label="Inflation"
                value={inputs.inflation}
                onChange={(inflation) => update({ inflation })}
                disabled={!inputs.todayPrices}
                help={
                  inputs.todayPrices
                    ? "Indonesia's target is 2.5% ± 1%; 3% is a cautious middle."
                    : "Used when your goal is in today's prices."
                }
              />
              <NumberField
                {...TAX}
                label="Tax on returns"
                value={inputs.tax}
                onChange={(tax) => setCost({ tax })}
                help={
                  custom
                    ? "Final tax taken from each interest payment."
                    : "Final tax taken from each interest payment. Set by your investment choice; changing it switches to Custom."
                }
              />
              <NumberField
                {...FEE}
                label="Yearly fees"
                value={inputs.fee}
                onChange={(fee) => update({ fee })}
                help="Only fees not already in your return, like a platform fee. If you pay zakat from this money, add 2.5%."
              />
              <NumberField
                {...EXIT}
                label="Exit cost"
                value={inputs.exit}
                onChange={(exit) => setCost({ exit })}
                help="One-time cost when you cash out: tax on the sale value, buy-back spread or broker fee."
              />
              <ViewToggle
                label="Return is quoted as"
                options={MODE_OPTIONS}
                value={inputs.returnMode}
                onChange={(returnMode) => update({ returnMode })}
                help="Fund returns are compound growth. Deposit and bond rates are usually a simple rate, paid monthly."
              />
            </div>
          </details>
        </section>
      </main>

      <p className="assumptions">
        Assumes the same return every year and a deposit at the end of each month, rounded up to the whole rupiah.
        Tax and costs follow your investment choice (Indonesian rules as of 30 Nov 2026) and your Advanced settings.
        For illustration only, not financial advice.
      </p>
    </>
  );
}
