import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export default function DistrictMap({ listings, selected, onSelect }) {
  const surface = useRef(null),
    mapRef = useRef(null);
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
      const icon = L.divIcon({
        className:
          "listing-marker" + (row.district === selected ? " chosen" : ""),
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      const marker = L.marker(row.coordinates, {
        icon,
        title: row.crop + " in " + row.district,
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
      label.textContent =
        row.crop + " · Grade " + row.grade + " · " + row.district;
      marker.bindTooltip(label, { direction: "top", offset: [0, -8] });
      marker
        .getElement()
        .setAttribute(
          "aria-label",
          "Filter " + row.crop + " in " + row.district,
        );
      marker.on("click", () => onSelect(row.district));
    }
    return () => group.remove();
  }, [listings, selected, onSelect]);
  const districts = [...new Set(listings.map((h) => h.district))];
  return (
    <section className="panel map-panel">
      <h2>District map</h2>
      <p>Select a pin to filter nearby stock.</p>
      <div
        ref={surface}
        className="map"
        aria-label="Sri Lanka listing locations"
      />
      <label className="field">
        <span>District</span>
        <select value={selected} onChange={(e) => onSelect(e.target.value)}>
          {["All districts", ...districts].map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </label>
    </section>
  );
}
