import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useLanguage } from "../translations/LanguageContext";

function popupContent(row, onOrder, closePopup) {
  const content = document.createElement("div");
  content.className = "marketplace-map-popup";
  const heading = document.createElement("strong");
  heading.textContent = row.crop || row.crop_type || "Harvest";
  content.append(heading);
  const details = [
    ["Quality Grade", row.grade],
    ["Moisture", row.moisture_pct == null ? null : `${row.moisture_pct}%`],
    [
      "Verified Weight",
      (row.verified_weight_kg ?? row.quantity_kg ?? row.kg) == null
        ? null
        : `${row.verified_weight_kg ?? row.quantity_kg ?? row.kg} kg`,
    ],
    [
      "Remaining Weight",
      (row.remaining_weight_kg ?? row.remaining) == null
        ? null
        : `${row.remaining_weight_kg ?? row.remaining} kg`,
    ],
    [
      "Unit Price",
      `LKR ${Number(row.unit_price_lkr ?? row.price ?? 0).toLocaleString(
        "en-LK",
        { minimumFractionDigits: 2, maximumFractionDigits: 2 },
      )}/kg`,
    ],
    ["District", row.district],
    ["Farm Address", row.farm_address],
    ["Farmer", row.farmer_name ?? row.farmer],
  ];
  for (const [label, value] of details) {
    const line = document.createElement("p");
    const name = document.createElement("b");
    name.textContent = `${label}: `;
    line.append(name, document.createTextNode(value ?? "—"));
    content.append(line);
  }
  const phone = row.farmer_phone;
  const phoneLine = document.createElement("p");
  const phoneLabel = document.createElement("b");
  phoneLabel.textContent = "Farmer Phone: ";
  phoneLine.append(phoneLabel);
  if (phone) {
    const link = document.createElement("a");
    link.href = `tel:${phone}`;
    link.textContent = phone;
    phoneLine.append(link);
  } else {
    phoneLine.append(document.createTextNode("—"));
  }
  content.append(phoneLine);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn";
  button.textContent = "Order / Select";
  button.addEventListener("click", () => {
    onOrder(row);
    closePopup();
  });
  content.append(button);
  return content;
}

export default function DistrictMap({
  listings,
  selected,
  onSelect,
  onOrder,
  districts: districtOptions,
  focusedListingId,
  mapTitle,
  mapSubtitle,
}) {
  const surface = useRef(null),
    mapRef = useRef(null);
  const { t, translateCrop, translateDistrict } = useLanguage();
  useEffect(() => {
    const map = L.map(surface.current, {
      scrollWheelZoom: false,
      zoomSnap: 0.25,
      minZoom: 5,
      maxZoom: 15,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);
    map.fitBounds(
      [
        [5.92, 79.52],
        [9.85, 81.9],
      ],
      { padding: [10, 10] },
    );
    mapRef.current = map;
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(surface.current);
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);
  useEffect(() => {
    const group = L.layerGroup().addTo(mapRef.current);
    let focusedMarker = null;
    for (const row of listings) {
      if (!row.coordinates) continue;
      const remaining = Number(
        row.remaining_weight_kg ?? row.remaining ?? row.quantity_kg ?? row.kg,
      );
      if (Number.isFinite(remaining) && remaining <= 0) continue;
      const cropLabel = translateCrop(row.crop);
      const districtLabel = translateDistrict(row.district);
      const icon = L.divIcon({
        className:
          "listing-marker" + (row.district === selected ? " chosen" : ""),
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      const marker = L.marker(row.coordinates, {
        icon,
        title: t("districtMap.markerTitle", {
          crop: cropLabel,
          district: districtLabel,
        }),
      }).addTo(group);
      const pin = marker.getElement();
      pin.style.backgroundColor =
        "hsl(" +
        Array.from(row.crop).reduce(
          (n, ch) => (n * 31 + ch.charCodeAt(0)) % 360,
          0,
        ) +
        " 62% 35%)";
      pin.dataset.grade = row.grade;
      pin.textContent = row.grade;
      const label = document.createElement("span");
      label.textContent = t("districtMap.markerTooltip", {
        crop: cropLabel,
        grade: row.grade,
        district: districtLabel,
      });
      marker.bindTooltip(label, { direction: "top", offset: [0, -8] });
      marker.getElement().setAttribute(
        "aria-label",
        t("districtMap.markerAriaLabel", {
          crop: cropLabel,
          district: districtLabel,
        }),
      );
      if (onOrder)
        marker.bindPopup(popupContent(row, onOrder, () => marker.closePopup()));
      marker.on("click", () => {
        onSelect?.(row.district);
        if (onOrder) marker.openPopup();
      });
      if (row.id === focusedListingId) focusedMarker = marker;
    }
    if (focusedMarker)
      mapRef.current.setView(focusedMarker.getLatLng(), 14);
    return () => group.remove();
  }, [
    listings,
    selected,
    onSelect,
    onOrder,
    focusedListingId,
    t,
    translateCrop,
    translateDistrict,
  ]);
  const districts =
    districtOptions || [...new Set(listings.map((h) => h.district))];
  return (
    <section className="panel map-panel">
      <h2>{mapTitle || t("districtMap.title")}</h2>
      <p>{mapSubtitle || t("districtMap.subtitle")}</p>
      <div
        ref={surface}
        className="map"
        aria-label={t("districtMap.mapAriaLabel")}
      />
      <label className="field">
        <span>{t("districtMap.districtLabel")}</span>
        <select value={selected} onChange={(e) => onSelect(e.target.value)}>
          <option value="All districts">{t("common.allDistricts")}</option>
          {districts.map((d) => (
            <option key={d} value={d}>
              {translateDistrict(d)}
            </option>
          ))}
        </select>
      </label>
    </section>
  );
}
