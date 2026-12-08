/**
 * Pluggable Integration Hooks & Mock Adapters
 * ---------------------------------------------------------------------------
 * These adapters isolate the Export Hub module from other teammates' modules:
 *  - Local Marketplace / Distribution (for Grade B crops)
 *  - Shared Auth / User Management (for resolving farmer, QA, buyer profiles)
 *  - Notifications / AI News & Events (for lot-ready & payout alerts)
 *
 * Replace these mock implementations with HTTP/service calls or shared DB
 * queries when integrating into the full GoviRoute-LK monorepo.
 */

const { randomUUID } = require('crypto');

/**
 * Adapter Hook: Route Grade B verified crops to the Local Distribution / Marketplace module.
 * Matches the teammate's `crop_listings` contract (grade: 'B', status: 'AVAILABLE').
 */
async function routeGradeBToLocalMarketplace(submission, qaOfficer) {
  const localListingPayload = {
    external_ref: `LOCAL-DIST-${randomUUID().slice(0, 8).toUpperCase()}`,
    source_module: 'EXPORT_HUB',
    source_submission_id: submission.submission_id,
    farmer_id: submission.farmer_id,
    qa_officer_id: qaOfficer?.user_id || submission.qa_officer_id,
    crop_type: submission.crop_type,
    quantity_kg: submission.actual_weight_kg,
    grade: 'B',
    status: 'AVAILABLE',
    district: submission.district,
    routed_at: new Date().toISOString(),
  };

  console.log('[IntegrationHook:LocalMarketplace] Routed Grade B crop to local distribution:', localListingPayload);

  return {
    accepted: true,
    adapter: 'MOCK_LOCAL_MARKETPLACE_ADAPTER',
    local_routing_ref: localListingPayload.external_ref,
    payload: localListingPayload,
  };
}

/**
 * Adapter Hook: Resolve user profile from Auth/User service.
 * Falls back to local seeded users table when running standalone.
 */
function resolveUserProfile(userId, usersList = []) {
  const user = usersList.find((u) => u.user_id === userId);
  if (!user) {
    return {
      user_id: userId,
      full_name: 'External User',
      role: 'UNKNOWN',
      district: 'Sri Lanka',
      source: 'EXTERNAL_PLACEHOLDER',
    };
  }
  return user;
}

/**
 * Adapter Hook: Emit domain events (e.g., LOT_READY_FOR_SALE, LOT_SOLD, PAYOUT_CALCULATED)
 * so Notification / AI News / Analytics modules can subscribe.
 */
async function emitExportHubEvent(eventName, payload) {
  console.log(`[IntegrationHook:EventBus] ${eventName}`, {
    timestamp: new Date().toISOString(),
    ...payload,
  });
  return { delivered: true, eventName };
}

module.exports = {
  routeGradeBToLocalMarketplace,
  resolveUserProfile,
  emitExportHubEvent,
};
