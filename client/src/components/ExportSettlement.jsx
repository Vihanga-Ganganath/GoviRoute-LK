import { CircleCheck, TriangleAlert } from "lucide-react";
import { money, payout } from "../services/platform";
import { useLanguage } from "../translations/LanguageContext";

export function ExportSettlement({
  lot,
  sale = lot.sale,
  fee = lot.fee,
  priced = true,
}) {
  const { t } = useLanguage();
  const rows = payout(lot, priced ? sale : 0, priced ? fee : 0);
  const netCents = Math.round(sale * 100) - Math.round(fee * 100);
  const paidCents = rows.reduce((n, r) => n + Math.round(r.amount * 100), 0);
  const feeCents = rows.reduce((n, r) => n + Math.round(r.feeShare * 100), 0);
  const balanced = netCents === paidCents && feeCents === Math.round(fee * 100);
  const Icon = balanced ? CircleCheck : TriangleAlert;
  const display = (value) => (priced ? money(value) : "—");
  return (
    <section className="settlement">
      <h3>{t("settlement.title")}</h3>
      <dl className="settlement-summary">
        {[
          [t("settlement.totalSaleAmount"), sale],
          [t("settlement.hubDeduction"), fee],
          [t("settlement.netPool"), netCents / 100],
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
                t("settlement.tableHeaders.farmer"),
                t("settlement.tableHeaders.contributedKg"),
                t("settlement.tableHeaders.weightShare"),
                t("settlement.tableHeaders.feeShare"),
                t("settlement.tableHeaders.netPayout"),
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
          {t("settlement.reconciliationSummary", {
            status: balanced
              ? t("settlement.reconciled")
              : t("settlement.mismatch"),
            paid: money(paidCents / 100),
            net: money(netCents / 100),
          })}
        </p>
      ) : (
        <p className="settlement-note">{t("settlement.pendingNote")}</p>
      )}
    </section>
  );
}
