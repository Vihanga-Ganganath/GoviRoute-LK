import { api } from "./http";
import { useSyncExternalStore } from "react";
import { positions, hubs } from "./geography";
const empty = {
  harvests: [],
  lots: [],
  resources: [],
  bookings: [],
  users: [],
  prices: [],
  news: [],
  pending: [],
  actors: [],
  actor: null,
};
let state = {
  ...empty,
  path: "",
  loading: true,
  error: "",
  busy: false,
  toast: null,
};
let revision = 0;
const listeners = new Set(),
  preferences = new Map();
function publish(patch) {
  state = { ...state, ...patch };
  listeners.forEach((f) => f());
}
function subscribe(f) {
  listeners.add(f);
  return () => listeners.delete(f);
}
export function usePlatform() {
  return useSyncExternalStore(subscribe, () => state);
}
export function dismiss() {
  publish({ toast: null });
}
export function selectActor(id) {
  if (state.busy) return;
  const actor = state.actors.find((a) => a.user_id === id);
  if (actor) {
    preferences.set(state.path, id);
    publish({ actor });
  }
}
const local = (r) => ({
  ...r,
  id: r.listing_id,
  crop: r.crop_type,
  kg: +r.quantity_kg,
  price: +r.unit_price_lkr,
  coordinates: [+r.lat, +r.lng],
  channel: "Local Marketplace",
});
const contribution = (r) => ({
  ...r,
  id: r.contribution_id,
  harvestId: r.contribution_id,
  crop: r.crop_type,
  kg: +(r.verified_weight_kg ?? r.estimated_weight_kg),
  channel: "Export Hub",
  status: r.verification_status,
});
export const normalizeLot = (r) => ({
  ...r,
  id: r.lot_id,
  code: r.qr_certificate_code,
  crop: r.crop_type,
  buyer: r.buyer_name,
  sale: +r.total_sale_amount_lkr,
  fee: +r.hub_and_logistics_fee_lkr,
  contributions: r.contributions.map(contribution),
});
export const trace = async (code) =>
  normalizeLot(await api("/exports/trace/" + encodeURIComponent(code)));
const roles = {
  "/farmer": ["FARMER"],
  "/qa": ["QA_OFFICER"],
  "/agent": ["AGENT"],
  "/exporter": ["EXPORTER", "FOREIGN_BUYER"],
};
export async function load(path = state.path, refresh = false) {
  const version = ++revision;
  if (!refresh) publish({ ...empty, path, loading: true, error: "" });
  try {
    const requested = roles[path],
      farmer = path === "/farmer",
      qa = path === "/qa",
      agent = path === "/agent",
      exporter = path === "/exporter";
    const [users, ls, cs, lsLots, rs, prices, news, queue] = await Promise.all([
      requested ? api("/users") : [],
      farmer || qa || agent ? api("/listings") : [],
      farmer || qa ? api("/exports/contributions") : [],
      farmer || exporter || path === "/trace" ? api("/exports/lots") : [],
      farmer ? api("/resources") : [],
      path === "/" ? api("/market-prices") : [],
      path === "/" ? api("/news") : [],
      qa ? api("/qa/pending") : null,
    ]);
    if (version !== revision) return;
    const actors = users.filter((u) => requested?.includes(u.role));
    publish({
      path,
      users,
      actors,
      actor:
        actors.find((a) => a.user_id === preferences.get(path)) ||
        actors[0] ||
        null,
      harvests: [...ls.map(local), ...cs.map(contribution)],
      lots: lsLots.map(normalizeLot),
      pending: queue
        ? [
            ...queue.listings.map(local),
            ...queue.contributions.map(contribution),
          ]
        : [],
      resources: rs.map((r) => ({
        ...r,
        id: r.resource_id,
        name: r.title,
        type: r.resource_type === "EQUIPMENT" ? "Equipment" : "Labour",
        rate: +r.rate_lkr,
        unit: r.rate_unit === "PER_DAY" ? "day" : "hour",
      })),
      bookings: rs.flatMap((r) =>
        r.bookings.map((b) => ({ ...b, resourceId: r.resource_id })),
      ),
      prices,
      news: news.map((n) => ({
        ...n,
        date: n.published_date,
        ...Object.fromEntries(
          ["EN", "SI", "TA"].map((l) => [
            l,
            n.ai_summaries?.[l] ||
              n.ai_summaries?.[l.toLowerCase()] ||
              "Summary unavailable",
          ]),
        ),
      })),
      loading: false,
      error: "",
    });
  } catch (e) {
    if (version === revision) publish({ loading: false, error: e.message });
  }
}
async function mutate(path, body, message) {
  if (state.busy) throw Error("Please wait for the current action.");
  if (!state.actor) throw Error("Select an active actor first.");
  publish({ busy: true });
  try {
    const result = await api(path, body);
    publish({
      toast: {
        id: Date.now(),
        text: typeof message === "function" ? message(result) : message,
      },
    });
    await load(state.path, true);
    return result;
  } catch (e) {
    publish({ toast: { id: Date.now(), text: e.message, error: true } });
    if (e.status === 409) await load(state.path, true);
    throw e;
  } finally {
    publish({ busy: false });
  }
}
export const money = (n) =>
  "LKR " + Number(n).toLocaleString("en-LK", { maximumFractionDigits: 2 });
export const weight = (lot) => Number(lot.current_weight_kg);
export function contributionPayouts(lot, sale = 0, fee = 0) {
  const total = BigInt(Math.round(weight(lot) * 100)),
    net = BigInt(Math.round(sale * 100) - Math.round(fee * 100));
  let accum = 0n,
    paid = 0n;
  return lot.contributions.map((row) => {
    accum += BigInt(Math.round(row.kg * 100));
    const next = total ? (2n * net * accum + total) / (2n * total) : 0n;
    const amount =
      row.payout_status === "PENDING_SALE"
        ? Number(next - paid) / 100
        : Number(row.net_payout_lkr);
    paid = next;
    return { ...row, share: weight(lot) ? row.kg / weight(lot) : 0, amount };
  });
}
export function payout(lot, sale, fee) {
  const farmers = new Map();
  for (const row of contributionPayouts(lot, sale, fee)) {
    const entry = farmers.get(row.farmer_id) || {
      farmer_id: row.farmer_id,
      farmer: row.farmer,
      kg: 0,
      share: 0,
      amount: 0,
    };
    entry.kg += row.kg;
    entry.share += row.share;
    entry.amount += row.amount;
    farmers.set(row.farmer_id, entry);
  }
  return [...farmers.values()];
}
export const platform = {
  register(f) {
    const farmer_id = state.actor.user_id;
    return f.channel === "Export Hub"
      ? mutate(
          "/exports/contributions",
          {
            farmer_id,
            crop_type: f.crop,
            hub_name: hubs[f.district],
            district: f.district,
            estimated_weight_kg: f.kg,
          },
          "Export contribution submitted for QA.",
        )
      : mutate(
          "/listings",
          {
            farmer_id,
            crop_type: f.crop,
            district: f.district,
            quantity_kg: f.kg,
            unit_price_lkr: f.price,
            lat: f.coordinates[0],
            lng: f.coordinates[1],
          },
          "Harvest submitted for QA.",
        );
  },
  verify(id, f) {
    const row = state.harvests.find((h) => h.id === id),
      exp = row.channel === "Export Hub";
    const coords = positions[row.district];
    return mutate(
      "/qa/verify-" + (exp ? "export" : "listing") + "/" + id,
      {
        qa_officer_id: state.actor.user_id,
        grade: f.grade,
        verified_weight_kg: f.kg,
        moisture_pct: f.moisture,
        lat: coords?.[0],
        lng: coords?.[1],
      },
      "QA verified. " +
        (exp && f.grade === "A"
          ? "Contribution pooled for export."
          : "Harvest available locally."),
    );
  },
  book(id) {
    return mutate(
      "/listings/" + id + "/book",
      { agent_id: state.actor.user_id },
      (r) => "LOCKED · " + new Date(r.locked_at).toLocaleString(),
    );
  },
  rate(id, stars) {
    return mutate(
      "/ratings",
      { reference_id: id, reviewer_id: state.actor.user_id, stars },
      "Farmer rating saved.",
    );
  },
  addResource(f) {
    return mutate(
      "/resources",
      {
        owner_id: state.actor.user_id,
        title: f.name,
        district: f.district,
        resource_type: f.type.toUpperCase(),
        rate_lkr: f.rate,
        rate_unit: f.unit === "day" ? "PER_DAY" : "PER_HOUR",
      },
      "Resource published.",
    );
  },
  reserve(id, start, end, hours) {
    return mutate(
      "/resources/book",
      {
        resource_id: id,
        farmer_id: state.actor.user_id,
        start_date: start,
        end_date: end,
        hours_per_day: hours,
      },
      (r) => "Resource booked · " + money(r.total_cost_lkr),
    );
  },
    cancelBooking(id) {
    return mutate(
      "/resources/cancel",
      {
        booking_id: id,
        farmer_id: state.actor.user_id,
      },
      "Booking cancelled successfully.",
    );
  },
  updateResourceAvailability(id, isAvailable) {
  return mutate(
    "/resources/availability",
    {
      resource_id: id,
      owner_id: state.actor.user_id,
      is_available: isAvailable,
    },
    isAvailable
      ? "Resource marked as available."
      : "Resource marked as unavailable.",
  );
},
// Send updated resource details to the backend
updateResource(id, details) {
  return mutate(
    "/resources/edit",
    {
      resource_id: id,
      owner_id: state.actor.user_id,
      title: details.name,
      resource_type:
        details.type === "Equipment" ? "EQUIPMENT" : "LABOUR",
      district: details.district,
      rate_lkr: Number(details.rate),
      rate_unit:
        details.unit === "day" ? "PER_DAY" : "PER_HOUR",
    },
    "Resource updated successfully.",
  );
},
  acquire(id, buyer, sale, fee) {
    return mutate(
      "/exports/lots/" + id + "/acquire",
      {
        buyer_id: state.actor.user_id,
        buyer_type: buyer,
        total_sale_amount_lkr: sale,
        hub_and_logistics_fee_lkr: fee,
      },
      "Export lot acquired. Farmer payouts recorded.",
    );
  },
};
