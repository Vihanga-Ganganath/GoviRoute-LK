import HubMap from "../components/HubMap";
import "../exportHub.css";
import { ExportSettlement } from "../components/ExportSettlement";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Ship, MapPin, ScanLine } from "lucide-react";
import { Heading, Badge, Modal, Field, Notice } from "../components/Workspace";
import { usePlatform, platform, weight, payout } from "../services/platform";

function Acquire({ lot, close, onSuccess }) {
  const { actor, busy } = usePlatform();
  const buyer =
    actor?.role === "FOREIGN_BUYER" ? "FOREIGN_BUYER" : "LICENSED_EXPORTER";
  const [sale, setSale] = useState(""),
    [fee, setFee] = useState("0"),
    [error, setError] = useState("");
  const valid =
    Number.isFinite(Number(sale)) &&
    Number(sale) <= 999999999999 &&
    Number(sale) > 0 &&
    fee !== "" &&
    Number(fee) >= 0 &&
    Number(fee) <= Number(sale);
  async function submit(e) {
    e.preventDefault();
    try {
      await platform.acquire(lot.id, buyer, Number(sale), Number(fee));
      onSuccess();
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <Modal title="Acquire Export Lot" onClose={close}>
      <p>
        {lot.crop} · {weight(lot).toLocaleString()} kg · {lot.district}
      </p>
      <form onSubmit={submit} className="stack">
        <p>
          <strong>Buyer pathway</strong> ·{" "}
          {buyer === "FOREIGN_BUYER"
            ? "Path B · Direct Foreign Buyer"
            : "Path A · Licensed Exporter"}
        </p>
        <div className="buyer-guide">
          <strong>{actor?.full_name}</strong>
          <p>
            {buyer === "FOREIGN_BUYER"
              ? "The foreign buyer acquires the lot directly and pays international freight separately. Enter only the farmer pool’s hub and logistics deduction below."
              : "The licensed local exporter collects the verified lot from one hub, avoiding farm-to-farm collection."}
          </p>
          <small>
            Sale outcome ·{" "}
            {buyer === "FOREIGN_BUYER"
              ? "DIRECT_FOREIGN_EXPORT"
              : "SOLD_TO_EXPORTER"}
          </small>
        </div>
        <div className="form-grid">
          <Field label="Sale amount (LKR)">
            <input
              type="number"
              min=".01"
              step=".01"
              required
              value={sale}
              onChange={(e) => setSale(e.target.value)}
            />
          </Field>
          <Field label="Hub / logistics fee (LKR)">
            <input
              type="number"
              min="0"
              max={sale || undefined}
              step=".01"
              required
              value={fee}
              onChange={(e) => setFee(e.target.value)}
            />
          </Field>
        </div>
        <ExportSettlement
          lot={lot}
          sale={valid ? Number(sale) : 0}
          fee={valid ? Number(fee) : 0}
          priced={valid}
        />
        <Notice>{error}</Notice>
        <button className="btn" disabled={!valid || busy || !actor}>
          Confirm acquisition
        </button>
      </form>
    </Modal>
  );
}
export default function Exporter() {
  const { lots } = usePlatform(),
    [lot, setLot] = useState(null),
    [msg, setMsg] = useState("");
  const priority = ["black pepper", "cinnamon", "cloves", "nutmeg"];
  const rank = (l) => {
    const i = priority.indexOf(l.crop.toLowerCase());
    return i < 0 ? priority.length : i;
  };
  const orderedLots = [...lots].sort((a, b) => rank(a) - rank(b));
  return (
    <>
      {/* Exporter portal banner */}
<Heading
  className="exporter-hero"
  title="Exporter / Foreign Buyer Portal"
  subtitle="Follow Grade A contributions from hub collection to export-ready lots."
/>
      <Notice>{msg}</Notice>
      <section className="panel">
        <h2>Export Hub Lots</h2>
        <div className="pool-board">
          {!lots.length && <p>No export lots have been registered yet.</p>}
          {orderedLots.map((l) => (
            <article className="item hub-split" key={l.id}>
              <div className="lot-details">
              <div className="row">
                <Ship />
                <Badge>
                  {["SOLD_TO_EXPORTER", "DIRECT_FOREIGN_EXPORT"].includes(
                    l.status,
                  )
                    ? "SOLD"
                    : l.status}
                </Badge>
              </div>
              <h3>{l.crop}</h3>
              <p>
                <MapPin size={15} />
                {l.hub_name}
              </p>
              <div className="row">
                <strong>
                  {weight(l).toLocaleString()} /{" "}
                  {Number(l.target_weight_kg).toLocaleString()} kg
                </strong>
                <span>
                  {((weight(l) * 100) / Number(l.target_weight_kg)).toFixed(1)}%
                </span>
              </div>
              <progress value={weight(l)} max={+l.target_weight_kg} />
              <span className="lot-remainder">
                {Math.max(
                  0,
                  Number((l.target_weight_kg - weight(l)).toFixed(2)),
                ).toLocaleString()}{" "}
                kg remaining to target
              </span>
              <div className="contributor-list">
                {payout(l, l.sale, l.fee).map((r) => (
                  <div key={r.farmer_id}>
                    <span>{r.farmer}</span>
                    <strong>
                      {r.kg} kg · {(r.share * 100).toFixed(1)}%
                    </strong>
                  </div>
                ))}
              </div>
              <p>
                {new Set(l.contributions.map((c) => c.farmer_id)).size}{" "}
                contributing farmers
              </p>
              {l.status === "READY_FOR_SALE" && (
                <button className="btn" onClick={() => setLot(l)}>
                  Acquire Export Lot
                </button>
              )}
              {["SOLD_TO_EXPORTER", "DIRECT_FOREIGN_EXPORT"].includes(
                l.status,
              ) && (
                <>
                  <small className="lot-outcome">
                    {l.status} · {l.buyer}
                  </small>
                  <details>
                    <summary>View sale and payout breakdown</summary>
                    <ExportSettlement lot={l} />
                  </details>
                </>
              )}
              {l.code && (
                <Link
                  className="text-link"
                  to={"/trace/" + encodeURIComponent(l.code)}
                >
                  <ScanLine size={15} /> View passport
                </Link>
              )}
              </div>
              <HubMap record={l} directions />
            </article>
          ))}
        </div>
      </section>
      {lot && (
        <Acquire
          lot={lot}
          close={() => setLot(null)}
          onSuccess={() => {
            setLot(null);
            setMsg(
              "Acquisition confirmed. Farmer payouts and the traceability passport have been updated.",
            );
          }}
        />
      )}
    </>
  );
}
