import { useState } from "react";
import { ExternalLink, LocateFixed, MapPin, Navigation } from "lucide-react";
import { distance, hubCatalog } from "../services/geography";
import "./hubMap.css";

export default function HubMap({ record, farms = [], directions = false }) {
  const [location, setLocation] = useState(null);
  const [choice, setChoice] = useState("");
  const [message, setMessage] = useState("");
  const name = record?.hub_name || record?.name;
  const hub = hubCatalog.find(h => h.name.toLowerCase() === name?.trim().toLowerCase());
  const lat = record?.hub_latitude ?? hub?.latitude;
  const lng = record?.hub_longitude ?? hub?.longitude;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return <p>Map location pending for {name || "this hub"}.</p>;
  }

  const destination = [lat, lng].join(",");
  const origins = farms.filter(f => f.channel === "Local Marketplace" &&
    f.coordinates?.length === 2 && f.coordinates.every(Number.isFinite));
  const farm = origins.find(f => f.id === choice) || origins[0];
  const origin = choice === "browser" ? location : farm?.coordinates;
  const params = new URLSearchParams({ api: "1", destination, travelmode: "driving", dir_action: "navigate" });
  if (origin) params.set("origin", origin.join(","));

  function locate() {
    if (!navigator.geolocation) {
      setMessage("Device location is unavailable. You can set your starting point in Google Maps.");
      return;
    }
    setMessage("Requesting device location…");
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setLocation([coords.latitude, coords.longitude]);
      setChoice("browser");
      setMessage("");
    }, () => setMessage("Device location unavailable. You can choose a starting point in Google Maps."),
    { timeout: 10000, maximumAge: 60000 });
  }

  return (
    <section className="hub-map" aria-label="Hub Location & Route Tracking">
      <h3>Hub Location &amp; Route Tracking</h3>
      <strong><MapPin size={16} />{name}</strong>
      <p>{record?.hub_address || hub?.address}</p>
      {(record?.hub_location_status ?? hub?.location_status) !== "confirmed" &&
        <small>Prototype hub drop-off point at a public reference facility. Confirm the receiving site before travelling.</small>}
      <iframe loading="lazy" title={"Google Maps location for " + name}
        src={"https://maps.google.com/maps?q=" + destination + "&z=15&output=embed"}
        referrerPolicy="no-referrer" allowFullScreen />
      {directions && <>
        {origins.length > 0 && <label className="field">
          Starting point
          <select value={choice || farm.id} onChange={e => setChoice(e.target.value)}>
            {origins.map(f => <option key={f.id} value={f.id}>{f.crop} listing · {f.district}</option>)}
            {location && <option value="browser">Device location</option>}
          </select>
        </label>}
        <button type="button" className="text-link" onClick={locate}><LocateFixed size={15} />Use my location</button>
        {message && <small role="status">{message}</small>}
        {origin && <p>{distance(origin, [lat, lng]).toFixed(1)} km straight-line from {choice === "browser" ? "your device" : "the selected farm listing"}</p>}
      </>}
      <div className="actions">
        <a className="btn secondary" href={"https://www.google.com/maps/dir/?" + params} target="_blank" rel="noopener noreferrer">
          <Navigation size={15} />{directions ? "Track route / Navigate in Google Maps" : "Driving directions"}
        </a>
        <a className="text-link" href={"https://www.google.com/maps/search/?api=1&query=" + destination} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={14} />Open in Google Maps
        </a>
      </div>
    </section>
  );
}
