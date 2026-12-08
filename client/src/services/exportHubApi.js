import { api } from "./http";
import { hubs, crops } from "./geography";

// Compatibility with the original standalone export widgets.
const adaptLot = (l) => ({
  ...l,
  qr_code_token: l.qr_certificate_code,
  progress_pct:
    (100 * Number(l.current_weight_kg)) / Number(l.target_weight_kg),
  remaining_kg: Math.max(0, l.target_weight_kg - l.current_weight_kg),
  net_distributable_lkr: l.total_sale_amount_lkr - l.hub_and_logistics_fee_lkr,
  shipping_freight_covered: l.buyer_type === "FOREIGN_BUYER",
  contributions: l.contributions.map((c) => ({
    ...c,
    farmer_name: c.farmer,
    qa_officer_name: c.officer,
    farmer_payout_lkr: c.net_payout_lkr,
  })),
});
export const exportHubApi = {
  async getMeta() {
    const users = await api("/users");
    const role = (r) => users.filter((u) => u.role === r);
    return {
      farmers: role("FARMER"),
      qa_officers: role("QA_OFFICER"),
      exporters: role("EXPORTER"),
      foreign_buyers: role("FOREIGN_BUYER"),
      default_target_weight_kg: 1000,
      hubs: Object.entries(hubs).map(([district, name]) => ({
        district,
        name,
      })),
      crops: crops.slice(4).map((name) => ({ name })),
    };
  },
  async listSubmissions(params = {}) {
    const records = await api("/exports/contributions");
    return {
      submissions: records
        .map((r) => ({
          ...r,
          submission_id: r.contribution_id,
          status: r.verification_status,
          farmer_name: r.farmer,
        }))
        .filter(
          (r) =>
            (!params.status || r.status === params.status) &&
            (!params.farmer_id || r.farmer_id === params.farmer_id),
        ),
    };
  },
  async registerSubmission(payload) {
    const result = await api("/exports/contributions", payload);
    return {
      submission: {
        ...payload,
        ...result,
        submission_id: result.contribution_id,
        status: result.verification_status,
      },
    };
  },
  async verifySubmission(id, payload) {
    const result = await api("/qa/verify-export/" + id, {
      ...payload,
      verified_weight_kg: payload.actual_weight_kg,
    });
    if (result.listing_id)
      return {
        local_distribution_handoff: { local_routing_ref: result.listing_id },
      };
    const { lots } = await this.listLots();
    return {
      lot: lots.find((l) =>
        l.contributions.some((c) => c.contribution_id === id),
      ),
    };
  },
  async listLots() {
    return { lots: (await api("/exports/lots")).map(adaptLot) };
  },
  async getLot(id) {
    const { lots } = await this.listLots();
    return { lot: lots.find((l) => l.lot_id === id) };
  },
  async sellLot(id, payload) {
    await api("/exports/lots/" + id + "/acquire", payload);
    return this.getLot(id);
  },
  async getTraceability(code) {
    const l = adaptLot(await api("/exports/trace/" + encodeURIComponent(code)));
    return {
      ...l,
      hub: { name: l.hub_name, district: l.district },
      qa_verification: {
        verified_grade: l.grade,
        officers: [
          ...new Set(l.contributions.map((c) => c.officer).filter(Boolean)),
        ],
      },
      weight_summary: {
        verified_total_kg: l.current_weight_kg,
        farmer_count: new Set(l.contributions.map((c) => c.farmer_id)).size,
      },
      buyer_and_export: { buyer_name: l.buyer_name, buyer_type: l.buyer_type },
    };
  },
};
