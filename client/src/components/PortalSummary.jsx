import {
  Activity,
  Boxes,
  ClipboardCheck,
  Wallet,
  Ship,
  Scale,
} from "lucide-react";
import { usePlatform, money, weight } from "../services/platform";
export default function PortalSummary() {
  const { path, actor, harvests, lots, pending, loading, error } =
    usePlatform();
  if (!["/farmer", "/qa", "/agent", "/exporter"].includes(path)) return null;
  const mine = harvests.filter((h) => h.farmer_id === actor?.user_id),
    available = harvests.filter((h) => h.status === "AVAILABLE"),
    booked = harvests.filter(
      (h) => h.booked_by_agent_id === actor?.user_id && h.status === "BOOKED",
    );
  const sum = (rows) =>
    rows.reduce((n, r) => n + r.kg, 0).toLocaleString() + " kg";
  const metrics = {
    "/farmer": [
      [
        Scale,
        "Active harvest",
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
        "Pending QA",
        mine.filter((h) => h.status === "PENDING_QA").length,
      ],
      [
        Wallet,
        "Allocated payout",
        money(mine.reduce((cents, h) => cents + Math.round(Number(h.allocated_payout_lkr ?? h.net_payout_lkr ?? 0) * 100), 0) / 100),
      ],
    ],
    "/qa": [
      [ClipboardCheck, "Awaiting inspection", pending.length],
      [Scale, "Queued weight", sum(pending)],
      [
        Activity,
        "Verified by you",
        harvests.filter((h) => h.qa_officer_id === actor?.user_id).length,
      ],
    ],
    "/agent": [
      [Boxes, "Available harvests", available.length],
      [Scale, "Available weight", sum(available)],
      [ClipboardCheck, "Your locked orders", booked.length],
    ],
    "/exporter": [
      [
        Ship,
        "Ready export lots",
        lots.filter((l) => l.status === "READY_FOR_SALE").length,
      ],
      [
        Scale,
        "Collecting weight",
        lots
          .filter((l) => l.status === "COLLECTING")
          .reduce((n, l) => n + weight(l), 0)
          .toLocaleString() + " kg",
      ],
      [
        Wallet,
        "Your acquisitions",
        lots.filter((l) => l.buyer_id === actor?.user_id).length,
      ],
    ],
  }[path];
  return (
    <>
      <div className="metric-grid">
        {metrics.map(([Icon, label, value]) => (
          <article key={label}>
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
