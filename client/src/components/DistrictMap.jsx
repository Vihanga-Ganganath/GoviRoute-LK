import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useLanguage } from "../translations/LanguageContext";

export default function DistrictMap({ listings, selected, onSelect }) {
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
    for (const row of listings) {
      if (!row.coordinates) continue;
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
      marker
        .getElement()
        .setAttribute(
          "aria-label",
          t("districtMap.markerAriaLabel", {
            crop: cropLabel,
            district: districtLabel,
          }),
        );
      marker.on("click", () => onSelect(row.district));
    }
    return () => group.remove();
  }, [listings, selected, onSelect, t, translateCrop, translateDistrict]);
  const districts = [...new Set(listings.map((h) => h.district))];
  return (
    <section className="panel map-panel">
      <h2>{t("districtMap.title")}</h2>
      <p>{t("districtMap.subtitle")}</p>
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
