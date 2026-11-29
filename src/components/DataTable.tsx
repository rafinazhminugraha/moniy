import type { MonthPoint, SavingsPlan } from "../lib/finance";
import { formatNumber } from "../lib/format";
import "./DataTable.css";

interface Props {
  plan: SavingsPlan;
  years: number;
  /** Show the deposit of each year (when it rises). */
  showMonthly: boolean;
  /** Inflation for the "in today's money" column, or null to hide it. */
  todayInflationPct: number | null;
  /** Exit cost in percent; adds closing rows when above 0. */
  exitPct: number;
}

/** Amounts without "Rp" so the columns fit; the caption says they are rupiah. */
const Rp = ({ value }: { value: number }) => <>{formatNumber(value)}</>;

interface Column {
  key: string;
  label: string;
  cell: (p: MonthPoint, year: number) => number;
  className?: string;
  sign?: "+" | "-";
}

export function DataTable({ plan, years, showMonthly, todayInflationPct, exitPct }: Props) {
  const rows = Array.from({ length: years }, (_, i) => plan.points[(i + 1) * 12]).filter(
    (p): p is MonthPoint => p !== undefined,
  );
  const hasTax = plan.end.tax > 0;
  const hasFee = plan.end.fee > 0;
  const split = hasTax || hasFee;

  const columns: Column[] = [
    ...(showMonthly ? [{ key: "monthly", label: "Monthly saving", cell: (p: MonthPoint) => p.deposit, className: "muted" }] : []),
    { key: "deposited", label: "Total deposited", cell: (p) => plan.saved + p.deposited, className: "muted" },
    split
      ? { key: "gross", label: "Gross returns", cell: (p) => p.gross, className: "gain", sign: "+" as const }
      : { key: "returns", label: "Returns", cell: (p) => p.gross, className: "gain", sign: "+" as const },
    ...(hasTax ? [{ key: "tax", label: "Tax paid", cell: (p: MonthPoint) => p.tax, className: "cost", sign: "-" as const }] : []),
    ...(hasFee ? [{ key: "fee", label: "Fees paid", cell: (p: MonthPoint) => p.fee, className: "cost", sign: "-" as const }] : []),
    { key: "balance", label: "Balance", cell: (p) => p.balance, className: "balance" },
    ...(todayInflationPct !== null
      ? [
          {
            key: "today",
            label: "In today's money",
            cell: (p: MonthPoint, year: number) => p.balance / Math.pow(1 + todayInflationPct / 100, year),
            className: "muted",
          },
        ]
      : []),
  ];

  return (
    <div className="table-wrap" tabIndex={0} aria-label="Yearly breakdown table">
      <table>
        <caption>Amounts in rupiah</caption>
        <thead>
          <tr>
            <th scope="col">Year</th>
            {columns.map((c) => (
              <th key={c.key} scope="col">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => {
            const year = p.month / 12;
            return (
              <tr key={p.month}>
                <th scope="row">{year}</th>
                {columns.map((c) => {
                  const v = c.cell(p, year);
                  return (
                    <td key={c.key} className={c.className}>
                      {c.sign && v > 0 ? (c.sign === "+" ? "+" : "−") : ""}
                      <Rp value={v} />
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
        {exitPct > 0 && (
          <tfoot>
            <tr>
              <th scope="row" colSpan={columns.length}>
                Exit cost when you cash out ({exitPct}%)
              </th>
              <td className="cost">
                {"−"}
                <Rp value={plan.exitCost} />
              </td>
            </tr>
            <tr>
              <th scope="row" colSpan={columns.length}>
                You keep
              </th>
              <td className="balance">
                <Rp value={plan.keep} />
              </td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
