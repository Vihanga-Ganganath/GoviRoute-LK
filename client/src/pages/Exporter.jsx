import HubMap from "../components/HubMap";
import "../exportHub.css";
import { ExportSettlement } from "../components/ExportSettlement";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Ship, MapPin, ScanLine } from "lucide-react";
import {
  Heading,
  Badge,
  Modal,
  Field,
  Notice,
  WorkspaceShell,
} from "../components/Workspace";
import { usePlatform, platform, weight, payout } from "../services/platform";
import { useLanguage } from "../translations/LanguageContext";

function Acquire({ lot, close, onSuccess }) {
  const { actor, busy } = usePlatform();
  const { t, translateCrop, translateDistrict, translateMessage } =
    useLanguage();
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
    <Modal title={t("exporter.acquireModalTitle")} onClose={close}>
      <p>
        {translateCrop(lot.crop)} · {weight(lot).toLocaleString()}{" "}
        {t("common.kg")} · {translateDistrict(lot.district)}
      </p>
      <form onSubmit={submit} className="stack">
        <p>
          <strong>{t("exporter.buyerPathway")}</strong> ·{" "}
          {buyer === "FOREIGN_BUYER"
            ? t("exporter.pathB")
            : t("exporter.pathA")}
        </p>
        <div className="buyer-guide">
          <strong>{actor?.full_name}</strong>
          <p>
            {buyer === "FOREIGN_BUYER"
              ? t("exporter.pathBDesc")
              : t("exporter.pathADesc")}
          </p>
          <small>
            {t("exporter.saleOutcome")} ·{" "}
            {buyer === "FOREIGN_BUYER"
              ? "DIRECT_FOREIGN_EXPORT"
              : "SOLD_TO_EXPORTER"}
          </small>
        </div>
        <div className="form-grid">
          <Field label={t("exporter.saleAmountLabel")}>
            <input
              type="number"
              min=".01"
              step=".01"
              required
              value={sale}
              onChange={(e) => setSale(e.target.value)}
            />
          </Field>
          <Field label={t("exporter.hubFeeLabel")}>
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
        <Notice>{translateMessage(error)}</Notice>
        <button className="btn" disabled={!valid || busy || !actor}>
          {t("exporter.confirmAcquisition")}
        </button>
      </form>
    </Modal>
  );
}
export default function Exporter() {
  const { lots } = usePlatform(),
    [lot, setLot] = useState(null),
    [msg, setMsg] = useState("");
  const { t, translateCrop, translateHub, translateStatus } = useLanguage();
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
  title={t("portals.exporter")}
  subtitle={t("exporter.subtitle")}
/>
      <WorkspaceShell
        className="exporter-workspace-shell"
        header={
          <div className="workspace-shell-header-title">
            {t("exporter.lotsTitle")}
          </div>
        }
      >
      <Notice>{msg}</Notice>
      <section className="panel">
        <div className="pool-board">
          {!lots.length && <p>{t("exporter.noLots")}</p>}
          {orderedLots.map((l) => {
            const badgeStatus = [
              "SOLD_TO_EXPORTER",
              "DIRECT_FOREIGN_EXPORT",
            ].includes(l.status)
              ? "SOLD"
              : l.status;
            return (
            <article className="item hub-split" key={l.id}>
              <div className="lot-details">
              <div className="row">
                <Ship />
                <Badge status={badgeStatus}>
                  {translateStatus(badgeStatus)}
                </Badge>
              </div>
              <h3>{translateCrop(l.crop)}</h3>
              <p>
                <MapPin size={15} />
                {translateHub(l.hub_name)}
              </p>
              <div className="row">
                <strong>
                  {weight(l).toLocaleString()} /{" "}
                  {Number(l.target_weight_kg).toLocaleString()} {t("common.kg")}
                </strong>
                <span>
                  {((weight(l) * 100) / Number(l.target_weight_kg)).toFixed(1)}%
                </span>
              </div>
              <progress value={weight(l)} max={+l.target_weight_kg} />
              <span className="lot-remainder">
                {t("exporter.remainingToTarget", {
                  kg: Math.max(
                    0,
                    Number((l.target_weight_kg - weight(l)).toFixed(2)),
                  ).toLocaleString(),
                })}
              </span>
              <div className="contributor-list">
                {payout(l, l.sale, l.fee).map((r) => (
                  <div key={r.farmer_id}>
                    <span>{r.farmer}</span>
                    <strong>
                      {r.kg} {t("common.kg")} · {(r.share * 100).toFixed(1)}%
                    </strong>
                  </div>
                ))}
              </div>
              <p>
                {t("exporter.contributingFarmers", {
                  count: new Set(l.contributions.map((c) => c.farmer_id)).size,
                })}
              </p>
              {l.status === "READY_FOR_SALE" && (
                <button className="btn" onClick={() => setLot(l)}>
                  {t("exporter.acquireLot")}
                </button>
              )}
              {["SOLD_TO_EXPORTER", "DIRECT_FOREIGN_EXPORT"].includes(
                l.status,
              ) && (
                <>
                  <small className="lot-outcome">
                    {translateStatus(l.status)} · {l.buyer}
                  </small>
                  <details>
                    <summary>{t("exporter.viewBreakdown")}</summary>
                    <ExportSettlement lot={l} />
                  </details>
                </>
              )}
              {l.code && (
                <Link
                  className="text-link"
                  to={"/trace/" + encodeURIComponent(l.code)}
                >
                  <ScanLine size={15} /> {t("exporter.viewPassport")}
                </Link>
              )}
              </div>
              <HubMap record={l} directions />
            </article>
            );
          })}
        </div>
      </section>
      {lot && (
        <Acquire
          lot={lot}
          close={() => setLot(null)}
          onSuccess={() => {
            setLot(null);
            setMsg(t("exporter.acquisitionSuccess"));
          }}
        />
      )}
      </WorkspaceShell>
    </>
  );
}
