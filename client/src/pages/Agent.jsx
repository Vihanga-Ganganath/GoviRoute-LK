import { positions, distance } from "../services/geography";
import LocationMap from "../components/DistrictMap";
import { useAction } from "../services/useAction";
import { useState } from "react";
import { MapPin, Leaf, Star } from "lucide-react";
import { Heading, Tabs, Badge, Modal, Notice } from "../components/Workspace";
import { platform, usePlatform, money } from "../services/platform";
import { useLanguage } from "../translations/LanguageContext";

const tabKeys = ["available", "booked"];
export default function Agent() {
  const { harvests, actor } = usePlatform(),
    [tab, setTab] = useState(tabKeys[0]),
    [crop, setCrop] = useState("All crops"),
    [district, setDistrict] = useState("All districts"),
    [radius, setRadius] = useState(0),
    [modal, setModal] = useState(null),
    [rating, setRating] = useState(0),
    [msg, run] = useAction();
  const {
    t,
    locale,
    translateCrop,
    translateDistrict,
    translateStatus,
  } = useLanguage();
  const tabItems = [
    { value: "available", label: t("agent.tabs.available") },
    { value: "booked", label: t("agent.tabs.booked") },
  ];
  const available = harvests.filter(
      (h) =>
        h.status === "AVAILABLE" &&
        (!radius ||
          distance(positions[actor?.district], h.coordinates) <= radius),
    ),
    mapRows = available.filter((h) => crop === "All crops" || h.crop === crop);
  const booked = tab === "booked",
    rows = booked
      ? harvests.filter(
          (h) =>
            h.status === "BOOKED" && h.booked_by_agent_id === actor?.user_id,
        )
      : mapRows.filter(
          (h) => district === "All districts" || h.district === district,
        );
  const close = () => setModal(null);
  function confirm() {
    run(
      () =>
        booked ? platform.rate(modal.id, rating) : platform.book(modal.id),
      booked ? t("agent.ratingSaved") : t("agent.stockLocked"),
      () => {
        close();
        setDistrict("All districts");
        setCrop("All crops");
      },
    );
  }
  return (
    <>
      <Heading
  className="agent-hero"
  title={t("portals.agent")}
  subtitle={t("agent.subtitle")}
/>
      <Tabs items={tabItems} value={tab} onChange={setTab} />
      <Notice>{msg}</Notice>
      <div className={booked ? "" : "split market-layout"}>
        {!booked && (
          <LocationMap
            listings={mapRows}
            selected={district}
            onSelect={setDistrict}
          />
        )}
        <section className="panel">
          <div className="row">
            <h2>{t(`agent.tabs.${tab}`)}</h2>
            {!booked && (
              <label className="field">
                <span>
                  {t("agent.distanceFrom", {
                    district: actor?.district
                      ? translateDistrict(actor.district)
                      : t("agent.profileDistrict"),
                  })}
                </span>
                <select
                  disabled={!positions[actor?.district]}
                  value={radius}
                  onChange={(e) => {
                    setRadius(+e.target.value);
                    setDistrict("All districts");
                  }}
                >
                  {[0, 25, 50, 100, 200].map((n) => (
                    <option value={n} key={n}>
                      {n
                        ? t("agent.distanceKm", { km: n })
                        : t("agent.anyDistance")}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {!booked && (
              <select
                aria-label={t("agent.filterByCrop")}
                value={crop}
                onChange={(e) => {
                  setCrop(e.target.value);
                  setDistrict("All districts");
                }}
              >
                <option value="All crops">{t("common.allCrops")}</option>
                {[...new Set(available.map((h) => h.crop))].map((c) => (
                  <option key={c} value={c}>
                    {translateCrop(c)}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="card-grid">
            {rows.map((h) => (
              <article className="item" key={h.id}>
                <div className="row">
                  <Leaf />
                  <Badge status={h.status}>{translateStatus(h.status)}</Badge>
                </div>
                <h3>{translateCrop(h.crop)}</h3>
                <p>
                  <MapPin size={14} />
                  {translateDistrict(h.district)} ·{" "}
                  {t("common.gradeLabel", { grade: h.grade })}
                </p>
                <strong>
                  {h.kg} {t("common.kg")} ·{" "}
                  {h.price
                    ? money(h.price) + "/" + t("common.kg")
                    : t("agent.priceOnRequest")}
                </strong>
                <p>{h.farmer}</p>
                {booked && h.locked_at && (
                  <small className="lock-stamp">
                    {t("agent.lockedStamp", {
                      date: new Date(h.locked_at).toLocaleString(locale),
                    })}
                  </small>
                )}
                <button
                  className="btn secondary"
                  disabled={!booked && !h.price}
                  onClick={() => {
                    setRating(h.rating || 0);
                    setModal(h);
                  }}
                >
                  {booked
                    ? h.rating
                      ? t("agent.editRating", { rating: h.rating })
                      : t("agent.rateFarmer")
                    : h.price
                      ? t("agent.lockAndBook")
                      : t("agent.awaitingFarmerPrice")}
                </button>
              </article>
            ))}
          </div>
          {!rows.length && <p>{t("agent.noMatchingStock")}</p>}
        </section>
      </div>
      {modal && (
        <Modal
          title={booked ? t("agent.rateFarmer") : t("agent.lockAndBook")}
          onClose={close}
        >
          <p>
            {translateCrop(modal.crop)} · {modal.kg} {t("common.kg")} ·{" "}
            {modal.farmer}
          </p>
          {booked ? (
            <div className="stars">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  aria-label={t("agent.starsAria", { count: n })}
                  aria-pressed={rating === n}
                  onClick={() => setRating(n)}
                >
                  <Star fill={n <= rating ? "currentColor" : "none"} />
                </button>
              ))}
            </div>
          ) : (
            <p>
              {t("agent.reserveNote")}{" "}
              {modal.price
                ? t("agent.totalAmount", {
                    amount: money(modal.booking_total_lkr),
                  })
                : t("agent.confirmPriceNote")}
            </p>
          )}
          <button
            className="btn"
            disabled={booked && !rating}
            onClick={confirm}
          >
            {booked ? t("agent.saveRating") : t("agent.confirmBooking")}
          </button>
        </Modal>
      )}
    </>
  );
}
