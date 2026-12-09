import { useState } from "react";
import { ExternalLink, LocateFixed, MapPin, Navigation } from "lucide-react";
import { distance, hubCatalog } from "../services/geography";
import { useLanguage } from "../translations/LanguageContext";
import "./hubMap.css";

export default function HubMap({ record, farms = [], directions = false }) {
  const [location, setLocation] = useState(null);
  const [choice, setChoice] = useState("");
  const [messageKey, setMessageKey] = useState("");
  const { t, translateHub, translateCrop, translateDistrict } = useLanguage();
  const name = record?.hub_name || record?.name;
  const displayName = name ? translateHub(name) : t("hubMap.defaultHub");
  const hub = hubCatalog.find(h => h.name.toLowerCase() === name?.trim().toLowerCase());
  const lat = record?.hub_latitude ?? hub?.latitude;
  const lng = record?.hub_longitude ?? hub?.longitude;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return <p>{t("hubMap.locationPending", { name: displayName })}</p>;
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
      setMessageKey("hubMap.geolocationUnsupported");
      return;
    }
    setMessageKey("hubMap.requestingLocation");
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setLocation([coords.latitude, coords.longitude]);
      setChoice("browser");
      setMessageKey("");
    }, () => setMessageKey("hubMap.geolocationUnavailable"),
    { timeout: 10000, maximumAge: 60000 });
  }

  return (
    <section className="hub-map" aria-label={t("hubMap.title")}>
      <h3>{t("hubMap.title")}</h3>
      <strong><MapPin size={16} />{displayName}</strong>
      <p>{record?.hub_address || hub?.address}</p>
      {(record?.hub_location_status ?? hub?.location_status) !== "confirmed" &&
        <small>{t("hubMap.prototypeNotice")}</small>}
      <iframe loading="lazy" title={t("hubMap.iframeTitle", { name: displayName })}
        src={"https://maps.google.com/maps?q=" + destination + "&z=15&output=embed"}
        referrerPolicy="no-referrer" allowFullScreen />
      {directions && <>
        {origins.length > 0 && <label className="field">
          {t("hubMap.startingPoint")}
          <select value={choice || farm.id} onChange={e => setChoice(e.target.value)}>
            {origins.map(f => (
              <option key={f.id} value={f.id}>
                {t("hubMap.listingOption", {
                  crop: translateCrop(f.crop),
                  district: translateDistrict(f.district),
                })}
              </option>
            ))}
            {location && <option value="browser">{t("hubMap.deviceLocation")}</option>}
          </select>
        </label>}
        <button type="button" className="text-link" onClick={locate}><LocateFixed size={15} />{t("hubMap.useMyLocation")}</button>
        {messageKey && <small role="status">{t(messageKey)}</small>}
        {origin && (
          <p>
            {t("hubMap.straightLineDistance", {
              km: distance(origin, [lat, lng]).toFixed(1),
              source:
                choice === "browser"
                  ? t("hubMap.yourDevice")
                  : t("hubMap.selectedFarm"),
            })}
          </p>
        )}
      </>}
      <div className="actions">
        <a className="btn secondary" href={"https://www.google.com/maps/dir/?" + params} target="_blank" rel="noopener noreferrer">
          <Navigation size={15} />{directions ? t("hubMap.navigateMaps") : t("hubMap.drivingDirections")}
        </a>
        <a className="text-link" href={"https://www.google.com/maps/search/?api=1&query=" + destination} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={14} />{t("hubMap.openGoogleMaps")}
        </a>
      </div>
    </section>
  );
}
