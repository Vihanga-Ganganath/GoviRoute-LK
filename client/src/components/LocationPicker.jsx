import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin } from "lucide-react";
import { positions } from "../services/geography";

export default function LocationPicker({ district, coordinates, onChange }) {
  const surface = useRef(null),
    mapRef = useRef(null),
    markerRef = useRef(null),
    initialCenter = useRef(coordinates || positions[district]),
    onChangeRef = useRef(onChange);
  const [locationError, setLocationError] = useState("");

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const initial = initialCenter.current;
    const map = L.map(surface.current, {
      scrollWheelZoom: false,
      zoomControl: true,
    }).setView(initial, 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);
    const marker = L.marker(initial, { draggable: true }).addTo(map);
    map.on("click", (event) =>
      onChangeRef.current([event.latlng.lat, event.latlng.lng]),
    );
    marker.on("dragend", () => {
      const { lat, lng } = marker.getLatLng();
      onChangeRef.current([lat, lng]);
    });
    mapRef.current = map;
    markerRef.current = marker;
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(surface.current);
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const center = positions[district];
    if (!center || !mapRef.current || !markerRef.current) return;
    markerRef.current.setLatLng(center);
    mapRef.current.setView(center, Math.max(mapRef.current.getZoom(), 12));
  }, [district]);

  useEffect(() => {
    if (!coordinates || !mapRef.current || !markerRef.current) return;
    markerRef.current.setLatLng(coordinates);
  }, [coordinates]);

  function useCurrentLocation() {
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not available in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => onChange([coords.latitude, coords.longitude]),
      () => setLocationError("Unable to get your current location."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div className="location-picker full">
      <div className="location-picker-heading">
        <div>
          <strong>Farm location</strong>
          <small>Click the map or drag the pin to set the exact farm location.</small>
        </div>
        <button
          className="btn secondary"
          type="button"
          onClick={useCurrentLocation}
        >
          <MapPin size={16} />
          Use My Current Location
        </button>
      </div>
      <div
        ref={surface}
        className="map farm-location-map"
        aria-label="Farm location picker map"
      />
      {locationError && (
        <p className="location-picker-error" role="status">
          {locationError}
        </p>
      )}
    </div>
  );
}
