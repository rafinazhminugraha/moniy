import type { SavingsPlan } from "../lib/finance";
import { formatNumber } from "../lib/format";
import "./DataTable.css";

interface Props {
  plan: SavingsPlan;
  years: number;
}

/** "Rp " is hidden on narrow screens so all four columns fit. */
const Rp = ({ value }: { value: number }) => (
  <>
    <span className="rp">Rp </span>
    {formatNumber(value)}
  </>
);

export function DataTable({ plan, years }: Props) {
  const rows = Array.from({ length: years }, (_, i) => plan.points[(i + 1) * 12]).filter((p) => p !== undefined);
  return (
    <div className="table-wrap" tabIndex={0} aria-label="Yearly breakdown table">
      <table>
        <thead>
          <tr>
            <th scope="col">Year</th>
            <th scope="col">Total Contributions</th>
            <th scope="col">Accumulated Returns</th>
            <th scope="col">Total Balance</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.month}>
              <th scope="row">{p.month / 12}</th>
              <td className="muted">
                <Rp value={p.principal} />
              </td>
              <td className="gain">
                +<Rp value={p.gain} />
              </td>
              <td className="balance">
                <Rp value={p.balance} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
