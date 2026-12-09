import HubMap from "./HubMap";
import { QRCodeSVG } from "qrcode.react";
import { Printer, Stamp } from "lucide-react";
import { Badge } from "./Workspace";
import { ExportSettlement } from "./ExportSettlement";

export function ExportCertificate({ lot }) {
  const sold = ["SOLD_TO_EXPORTER", "DIRECT_FOREIGN_EXPORT", "SOLD"].includes(
    lot.status,
  );
  const url = new URL(
    "/trace/" + encodeURIComponent(lot.code),
    window.location.origin,
  ).href;
  const date = (value) =>
    value
      ? new Date(value).toLocaleString("en-GB", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Colombo",
        })
      : "Unrecorded";
  return (
    <article className="certificate passport-sheet">
      <header className="passport-head">
        <div>
          <span className="seal">
            <Stamp size={28} />
          </span>
          <h2>Traceability Certificate</h2>
          <p>
            GoviRoute LK · {lot.crop} · {lot.district}
          </p>
          <code>{lot.code}</code>
        </div>
        <a
          className="passport-qr"
          href={url}
          aria-label="Open this lot’s QR passport"
        >
          <QRCodeSVG
            value={url}
            size={152}
            marginSize={4}
            level="M"
            title="Scan to open lot passport"
          />
        </a>
      </header>
      <div className="passport-actions">
        <button className="btn secondary" onClick={() => window.print()}>
          <Printer size={16} />
          Print / save PDF
        </button>
      </div>
      <section className="hub-split">
        <div>
        <h3>Hub intake & consolidation</h3>
        <dl className="custody-data">
          {[
            ["Consolidation hub", lot.hub_name],
            ["Lot opened", date(lot.created_at)],
            [
              "Verified pool",
              Number(lot.current_weight_kg).toLocaleString() +
                " / " +
                Number(lot.target_weight_kg).toLocaleString() +
                " kg",
            ],
            ["Pool status", sold ? "SOLD" : lot.status],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        </div>
        <HubMap record={lot} />
      </section>
      <section>
        <h3>Farmer handover & QA inspections</h3>
        {lot.contributions.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {[
                    "Farmer / submitted",
                    "Verified weight",
                    "Grade / moisture",
                    "QA officer / verified",
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lot.contributions.map((c) => (
                  <tr key={c.id}>
                    <td>
                      {c.farmer}
                      <small>{date(c.submitted_at)}</small>
                    </td>
                    <td>{c.kg.toLocaleString()} kg</td>
                    <td>
                      Grade {c.grade || lot.grade}
                      <small>
                        {c.moisture_pct == null
                          ? "Moisture unrecorded"
                          : c.moisture_pct + "% moisture"}
                      </small>
                    </td>
                    <td>
                      {c.officer || "Officer unrecorded"}
                      <small>{date(c.verified_at)}</small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>Awaiting the first verified farmer contribution.</p>
        )}
      </section>
      <section>
        <h3>Buyer handover</h3>
        {sold ? (
          <dl className="custody-data">
            {[
              ["Buyer", lot.buyer || "Unrecorded"],
              [
                "Export pathway",
                lot.buyer_type === "FOREIGN_BUYER"
                  ? "Path B · Direct foreign buyer"
                  : "Path A · Licensed exporter",
              ],
              [
                "Freight responsibility",
                lot.shipping_responsibility || "Unrecorded",
              ],
              ["Acquired", date(lot.sold_at)],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p>
            {lot.status === "READY_FOR_SALE"
              ? "Verified lot available for acquisition."
              : "Collection in progress. Buyer assignment follows QA pooling."}
          </p>
        )}
        <Badge>{lot.status}</Badge>
      </section>
      <ExportSettlement lot={lot} priced={sold} />
      <small>All certificate times are shown in Sri Lanka time.</small>
    </article>
  );
}
