import { CircleCheck, TriangleAlert } from "lucide-react";
import { money, payout } from "../services/platform";

export function ExportSettlement({
  lot,
  sale = lot.sale,
  fee = lot.fee,
  priced = true,
}) {
  const rows = payout(lot, priced ? sale : 0, priced ? fee : 0);
  const netCents = Math.round(sale * 100) - Math.round(fee * 100);
  const paidCents = rows.reduce((n, r) => n + Math.round(r.amount * 100), 0);
  const feeCents = rows.reduce((n, r) => n + Math.round(r.feeShare * 100), 0);
  const balanced = netCents === paidCents && feeCents === Math.round(fee * 100);
  const Icon = balanced ? CircleCheck : TriangleAlert;
  const display = (value) => (priced ? money(value) : "—");
  return (
    <section className="settlement">
      <h3>Farmer payout split</h3>
      <dl className="settlement-summary">
        {[
          ["Total sale amount", sale],
          ["Hub & logistics deduction", fee],
          ["Net distributable pool", netCents / 100],
        ].map(([label, n]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{display(n)}</dd>
          </div>
        ))}
      </dl>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {[
                "Farmer",
                "Contributed kg",
                "Weight share",
                "Fee share (LKR)",
                "Net payout (LKR)",
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.farmer_id}>
                <td>{r.farmer}</td>
                <td>{r.kg.toLocaleString()}</td>
                <td>{(100 * r.share).toFixed(2)}%</td>
                <td>
                  {priced
                    ? r.feeShare.toLocaleString("en-LK", {
                        minimumFractionDigits: 2,
                      })
                    : "—"}
                </td>
                <td>
                  {priced
                    ? r.amount.toLocaleString("en-LK", {
                        minimumFractionDigits: 2,
                      })
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {priced ? (
        <p className={"reconciliation " + (!balanced ? "mismatch" : "")}>
          <Icon size={16} />
          {balanced ? "Reconciled" : "Reconciliation mismatch"} · Farmer
          allocations {money(paidCents / 100)} / net pool{" "}
          {money(netCents / 100)}
        </p>
      ) : (
        <p className="settlement-note">
          Payouts are calculated when the lot is acquired.
        </p>
      )}
    </section>
  );
}
