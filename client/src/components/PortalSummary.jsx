import {
  Activity,
  Boxes,
  ClipboardCheck,
  Wallet,
  Ship,
  Scale,
} from "lucide-react";
import { usePlatform, money, weight } from "../services/platform";
import { useLanguage } from "../translations/LanguageContext";

export default function PortalSummary() {
  const { path, actor, harvests, lots, pending, loading, error } =
    usePlatform();
  const { t } = useLanguage();
  if (!["/farmer", "/qa", "/agent", "/exporter"].includes(path)) return null;
  const mine = harvests.filter((h) => h.farmer_id === actor?.user_id),
    available = harvests.filter((h) => h.status === "AVAILABLE"),
    booked = harvests.filter(
      (h) => h.booked_by_agent_id === actor?.user_id && h.status === "BOOKED",
    );
  const kgUnit = t("common.kg");
  const sum = (rows) =>
    rows.reduce((n, r) => n + r.kg, 0).toLocaleString() + " " + kgUnit;
  const metrics = {
    "/farmer": [
      [
        Scale,
        t("summary.farmer.activeHarvest"),
        sum(
          mine.filter(
            (h) =>
              ["AVAILABLE", "PENDING_QA", "POOLED"].includes(h.status) &&
              (!h.payout_status || h.payout_status === "PENDING_SALE"),
          ),
        ),
      ],
      [
        ClipboardCheck,
        t("summary.farmer.pendingQa"),
        mine.filter((h) => h.status === "PENDING_QA").length,
      ],
      [
        Wallet,
        t("summary.farmer.allocatedPayout"),
        money(mine.reduce((cents, h) => cents + Math.round(Number(h.allocated_payout_lkr ?? h.net_payout_lkr ?? 0) * 100), 0) / 100),
      ],
    ],
    "/qa": [
      [ClipboardCheck, t("summary.qa.awaitingInspection"), pending.length],
      [Scale, t("summary.qa.queuedWeight"), sum(pending)],
      [
        Activity,
        t("summary.qa.verifiedByYou"),
        harvests.filter((h) => h.qa_officer_id === actor?.user_id).length,
      ],
    ],
    "/agent": [
      [Boxes, t("summary.agent.availableHarvests"), available.length],
      [Scale, t("summary.agent.availableWeight"), sum(available)],
      [ClipboardCheck, t("summary.agent.lockedOrders"), booked.length],
    ],
    "/exporter": [
      [
        Ship,
        t("summary.exporter.readyLots"),
        lots.filter((l) => l.status === "READY_FOR_SALE").length,
      ],
      [
        Scale,
        t("summary.exporter.collectingWeight"),
        lots
          .filter((l) => l.status === "COLLECTING")
          .reduce((n, l) => n + weight(l), 0)
          .toLocaleString() +
          " " +
          kgUnit,
      ],
      [
        Wallet,
        t("summary.exporter.acquisitions"),
        lots.filter((l) => l.buyer_id === actor?.user_id).length,
      ],
    ],
  }[path];
  return (
    <>
      <div className="metric-grid">
        {metrics.map(([Icon, label, value], index) => (
          <article key={index}>
            <div>
              <Icon size={18} />
              {label}
            </div>
            <strong>{loading || error ? "—" : value}</strong>
          </article>
        ))}
      </div>
    </>
  );
}
