import positions from "../../../shared/districts.json";
import hubCatalog from "../../../shared/export-hubs.json";
export { positions, hubCatalog };
export const hubs = Object.fromEntries(hubCatalog.map(h => [h.town, h.name]));
export const crops = [
  "Tomato",
  "Carrot",
  "Green beans",
  "Cabbage",
  "Cinnamon",
  "Black Pepper",
  "Cloves",
  "Nutmeg",
];
export function distance(a, b) {
  if (!a || !b) return Infinity;
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 +
    Math.cos(a[0] * rad) *
      Math.cos(b[0] * rad) *
      Math.sin(((b[1] - a[1]) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
export function nearestHub(district) {
  const km = hub => distance(positions[district], [hub.latitude, hub.longitude]);
  return hubCatalog.reduce((best, hub) => km(hub) < km(best) ? hub : best).town;
}
