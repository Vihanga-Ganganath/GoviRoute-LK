import positions from "../../../shared/districts.json";
export { positions };
export const hubs = {
  Galle: "Galle Cinnamon & Spice Hub",
  Matale: "Matale Spice Consolidation Hub",
  Kandy: "Kandy Govijana Export Hub",
  Kurunegala: "Kurunegala Agri Export Center",
};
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
  return Object.keys(hubs).sort(
    (a, b) =>
      distance(positions[district], positions[a]) -
      distance(positions[district], positions[b]),
  )[0];
}
