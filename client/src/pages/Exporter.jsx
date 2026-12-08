import { useState } from "react";
import { Link } from "react-router-dom";
import { Ship, MapPin, ScanLine } from "lucide-react";
import {
  Heading,
  Badge,
  Modal,
  Field,
  Notice,
  SplitTable,
} from "../components/Workspace";
import {
  selectActor,
  usePlatform,
  platform,
  weight,
  payout,
  money,
} from "../services/platform";

function Acquire({ lot, close, onSuccess }) {
  const { actor, actors, busy } = usePlatform();
  const buyer =
    actor?.role === "FOREIGN_BUYER" ? "FOREIGN_BUYER" : "LICENSED_EXPORTER";
  const [sale, setSale] = useState(""),
    [fee, setFee] = useState("0"),
    [error, setError] = useState("");
  const valid =
    Number(sale) > 0 &&
    fee !== "" &&
    Number(fee) >= 0 &&
    Number(fee) <= Number(sale);
  const rows = payout(
    lot,
    valid ? Number(sale) : 0,
    valid ? Number(fee) : 0,
  ).map((r) => ({ ...r, display: valid ? money(r.amount) : "—" }));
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
        <Field label="Buyer pathway">
          <select
            value={buyer}
            onChange={(e) => {
              const target = actors.find(
                (a) =>
                  a.role ===
                  (e.target.value === "FOREIGN_BUYER"
                    ? "FOREIGN_BUYER"
                    : "EXPORTER"),
              );
              if (target) selectActor(target.user_id);
            }}
          >
            <option
              value="LICENSED_EXPORTER"
              disabled={!actors.some((a) => a.role === "EXPORTER")}
            >
              Licensed Exporter
            </option>
            <option
              value="FOREIGN_BUYER"
              disabled={!actors.some((a) => a.role === "FOREIGN_BUYER")}
            >
              Direct Foreign Buyer (Buyer Covers Freight)
            </option>
          </select>
        </Field>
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
        <div className="calculator">
          <small>{actor?.full_name} · Gross sale less logistics</small>
          <strong>{valid ? money(sale - fee) : "—"}</strong>
          <span>Net farmer pool</span>
        </div>
        <h3>Farmer payout split</h3>
        <SplitTable rows={rows} />
        <strong>Net farmer payout · {valid ? money(sale - fee) : "—"}</strong>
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
  return (
    <>
      <Heading
        title="Exporter / Foreign Buyer Portal"
        subtitle="Follow Grade A contributions from hub collection to export-ready lots."
      />
      <Notice>{msg}</Notice>
      <section className="panel">
        <h2>Export Hub Lots</h2>
        <div className="card-grid">
          {!lots.length && <p>No export lots have been registered yet.</p>}
          {lots.map((l) => (
            <article className="item" key={l.id}>
              <div className="row">
                <Ship />
                <Badge>{l.status}</Badge>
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
                {new Set(l.contributions.map((c) => c.farmer)).size}{" "}
                contributing farmers
              </p>
              {l.status === "READY_FOR_SALE" && (
                <button className="btn" onClick={() => setLot(l)}>
                  Acquire Export Lot
                </button>
              )}
              {l.code && (
                <Link className="text-link" to={"/trace/" + l.code}>
                  <ScanLine size={15} /> View passport
                </Link>
              )}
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
