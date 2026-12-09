const hubs = require("../../shared/export-hubs.json");

function withHubLocation(record) {
  const name = (record.hub_name || record.name || "").trim().toLowerCase();
  const hub = hubs.find(item => item.name.toLowerCase() === name);
  return {
    ...record,
    hub_latitude: hub?.latitude ?? null,
    hub_longitude: hub?.longitude ?? null,
    hub_address: hub?.address ?? null,
    hub_location_status: hub?.location_status ?? "unknown",
    hub_location_source: hub?.source ?? null,
  };
}

module.exports = { hubs, withHubLocation };
