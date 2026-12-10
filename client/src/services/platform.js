import { api } from "./http";
import { useSyncExternalStore } from "react";
import { positions, hubs, hubCatalog } from "./geography";
const empty = {
  harvests: [],
  lots: [],
  resources: [],
  bookings: [],
  users: [],
  prices: [],
  news: [],
  pending: [],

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
const listeners = new Set();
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
const local = (r) => ({
  ...r,
  id: r.listing_id,
  crop: r.crop_type,
  kg: +r.quantity_kg,
  price: +r.unit_price_lkr,
  coordinates: r.lat == null || r.lng == null ? null : [+r.lat, +r.lng],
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
  code: r.qr_code_token ?? r.qr_certificate_code,
  crop: r.crop_type,
  buyer: r.buyer_name,
  sale: +r.total_sale_amount_lkr,
  fee: +r.hub_and_logistics_fee_lkr,
  contributions: r.contributions.map(contribution),
});
export const trace = async (code) =>
  normalizeLot(await api("/exports/trace/" + encodeURIComponent(code)));
export function getLocalMarketplaceListings(filters = {}) {
  const query = new URLSearchParams();
  if (filters.district) query.set("district", filters.district);
  if (filters.crop_type) query.set("crop_type", filters.crop_type);
  const suffix = query.toString();
  return api("/local-marketplace/listings" + (suffix ? "?" + suffix : ""));
}
export function placeLocalOrder({ listing_id, ordered_weight_kg }) {
  return api("/local-marketplace/orders", { listing_id, ordered_weight_kg });
}
export function getMyLocalOrders() {
  return api("/local-marketplace/orders/my");
}
export function updateLocalOrderStatus(orderId, status) {
  return api(
    "/local-marketplace/orders/" + encodeURIComponent(orderId) + "/status",
    { status },
    "PATCH",
  );
}
const roles = {
  "/farmer": ["FARMER"],
  "/qa": ["QA_OFFICER"],
  "/agent": ["AGENT"],
  "/exporter": ["EXPORTER", "FOREIGN_BUYER"],
};
export async function load(
  path = state.path,
  refresh = false,
  user = state.actor,
) {
  const version = ++revision;
  if (!refresh)
    publish({ ...empty, path, loading: true, error: "", toast: null });
  try {
    const requested = roles[path],
      farmer = path === "/farmer",
      qa = path === "/qa",
      agent = path === "/agent",
      exporter = path === "/exporter";
    if (requested && !requested.includes(user?.role)) {
      publish({ loading: false });
      return;
    }
    const [users, ls, cs, lsLots, rs, prices, news, queue] = await Promise.all([
      farmer ? api("/users?role=FARMER") : [],
      farmer || qa || agent ? api("/listings") : [],
      farmer || qa ? api("/exports/contributions") : [],
      farmer || exporter ? api("/exports/lots") : [],
      farmer ? api("/resources") : [],
      path === "/" ? api("/market-prices") : [],
      path === "/" ? api("/news") : [],
      qa ? api("/qa/pending") : null,
    ]);
    if (version !== revision) return;

    publish({
      path,
      users,
      actor:
        requested && user
          ? { ...user, user_id: user.id || user.user_id }
          : null,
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
        checkedDate: n.checked_date,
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
  if (!state.actor) throw Error("Sign in to continue.");
  const owner = state.actor.user_id;
  publish({ busy: true });
  try {
    const result = await api(path, body);
    if (state.actor?.user_id !== owner) return result;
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
  const feeCents = BigInt(Math.round(fee * 100));
  const allocated = (cents, kg) =>
    total ? (2n * cents * kg + total) / (2n * total) : 0n;
  let feePaid = 0n,
    accum = 0n,
    paid = 0n;
  return lot.contributions.map((row) => {
    accum += BigInt(Math.round(row.kg * 100));
    const next = allocated(net, accum),
      nextFee = allocated(feeCents, accum);
    const settled = [
      "SOLD_TO_EXPORTER",
      "DIRECT_FOREIGN_EXPORT",
      "SOLD",
    ].includes(lot.status);
    const feeShare = settled
      ? Number(row.fee_deduction_lkr)
      : Number(nextFee - feePaid) / 100;
    feePaid = nextFee;
    const amount = !settled
      ? Number(next - paid) / 100
      : Number(row.net_payout_lkr);
    paid = next;
    return {
      ...row,
      share: settled
        ? Number(row.weight_share_pct) / 100
        : weight(lot)
          ? row.kg / weight(lot)
          : 0,
      feeShare,
      amount,
    };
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
      feeShare: 0,
    };
    entry.kg += row.kg;
    entry.share += row.share;
    entry.amount =
      (Math.round(entry.amount * 100) + Math.round(row.amount * 100)) / 100;
    entry.feeShare =
      (Math.round(entry.feeShare * 100) + Math.round(row.feeShare * 100)) / 100;
    farmers.set(row.farmer_id, entry);
  }
  return [...farmers.values()];
}
export const platform = {
  priceListing(id, price) {
    return mutate("/listings/" + id + "/price", { unit_price_lkr: price }, "Listing price saved.");
  },
  register(f) {
    return f.channel === "Export Hub"
      ? mutate(
          "/exports/contributions",
          {
            crop_type: f.crop,
            hub_name: hubs[f.district],
            district: hubCatalog.find(h => h.town === f.district)?.district,
            estimated_weight_kg: f.kg,
          },
          "Export contribution submitted for QA.",
        )
      : mutate(
          "/listings",
          {
            crop_type: f.crop,
            district: f.district,
            quantity_kg: f.kg,
            unit_price_lkr: f.price,
            lat: f.coordinates[0],
            lng: f.coordinates[1],
            farm_address: f.farm_address,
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
      {},
      (r) => "LOCKED · " + new Date(r.locked_at).toLocaleString(),
    );
  },
  rate(id, stars) {
    return mutate(
      "/ratings",
      { reference_id: id, stars },
      "Farmer rating saved.",
    );
  },
  addResource(f) {
    return mutate(
      "/resources",
      {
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

        start_date: start,
        end_date: end,
        hours_per_day: hours,
      },
      (r) => "Resource booked · " + money(r.total_cost_lkr),
    );
  },
      // Cancel a booking for the authenticated farmer
  cancelBooking(id) {
    return mutate(
      "/resources/cancel",
      {
        booking_id: id,
      },
      "Booking cancelled successfully.",
    );
  },

  // Update the availability of an owned resource
  updateResourceAvailability(id, isAvailable) {
    return mutate(
      "/resources/availability",
      {
        resource_id: id,
        is_available: isAvailable,
      },
      isAvailable
        ? "Resource marked as available."
        : "Resource marked as unavailable.",
    );
  },

  // Delete a resource owned by the authenticated farmer
deleteResource(id) {
  return mutate(
    "/resources/delete",
    {
      resource_id: id,
    },
    "Resource deleted successfully."
  );
},

  // Send updated resource details to the backend
  updateResource(id, details) {
    return mutate(
      "/resources/edit",
      {
        resource_id: id,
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
        buyer_type: buyer,
        total_sale_amount_lkr: sale,
        hub_and_logistics_fee_lkr: fee,
      },
      "Export lot acquired. Farmer payouts recorded.",
    );
  },
};
