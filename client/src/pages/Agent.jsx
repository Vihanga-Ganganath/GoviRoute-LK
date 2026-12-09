import { positions, distance } from "../services/geography";
import LocationMap from "../components/DistrictMap";
import { useAction } from "../services/useAction";
import { useState } from "react";
import { MapPin, Leaf, Star } from "lucide-react";
import { Heading, Tabs, Badge, Modal, Notice } from "../components/Workspace";
import { platform, usePlatform, money } from "../services/platform";
const tabs = ["Available stock", "My Booked Orders"];
export default function Agent() {
  const { harvests, actor } = usePlatform(),
    [tab, setTab] = useState(tabs[0]),
    [crop, setCrop] = useState("All crops"),
    [district, setDistrict] = useState("All districts"),
    [radius, setRadius] = useState(0),
    [modal, setModal] = useState(null),
    [rating, setRating] = useState(0),
    [msg, run] = useAction();
  const available = harvests.filter(
      (h) =>
        h.status === "AVAILABLE" &&
        (!radius ||
          distance(positions[actor?.district], h.coordinates) <= radius),
    ),
    mapRows = available.filter((h) => crop === "All crops" || h.crop === crop);
  const booked = tab === tabs[1],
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
      booked
        ? "Farmer rating saved."
        : "Stock locked. Find it in My Booked Orders.",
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
  title="Local Agent Portal"
  subtitle="Find verified local harvests and reserve stock directly from farmers."
/>
      <Tabs items={tabs} value={tab} onChange={setTab} />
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
            <h2>{tab}</h2>
            {!booked && (
              <label className="field">
                <span>
                  Distance from {actor?.district || "profile district"}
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
                      {n ? n + " km" : "Any distance"}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {!booked && (
              <select
                aria-label="Filter by crop"
                value={crop}
                onChange={(e) => {
                  setCrop(e.target.value);
                  setDistrict("All districts");
                }}
              >
                {["All crops", ...new Set(available.map((h) => h.crop))].map(
                  (c) => (
                    <option key={c}>{c}</option>
                  ),
                )}
              </select>
            )}
          </div>
          <div className="card-grid">
            {rows.map((h) => (
              <article className="item" key={h.id}>
                <div className="row">
                  <Leaf />
                  <Badge>{h.status}</Badge>
                </div>
                <h3>{h.crop}</h3>
                <p>
                  <MapPin size={14} />
                  {h.district} · Grade {h.grade}
                </p>
                <strong>
                  {h.kg} kg ·{" "}
                  {h.price ? money(h.price) + "/kg" : "Price on request"}
                </strong>
                <p>{h.farmer}</p>
                {booked && h.locked_at && (
                  <small className="lock-stamp">
                    LOCKED · {new Date(h.locked_at).toLocaleString()}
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
                      ? "Edit rating (" + h.rating + "/5)"
                      : "Rate farmer"
                    : h.price ? "Lock & Book Stock" : "Awaiting farmer price"}
                </button>
              </article>
            ))}
          </div>
          {!rows.length && <p>No matching stock.</p>}
        </section>
      </div>
      {modal && (
        <Modal
          title={booked ? "Rate farmer" : "Lock & Book Stock"}
          onClose={close}
        >
          <p>
            {modal.crop} · {modal.kg} kg · {modal.farmer}
          </p>
          {booked ? (
            <div className="stars">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  aria-label={n + " stars"}
                  aria-pressed={rating === n}
                  onClick={() => setRating(n)}
                >
                  <Star fill={n <= rating ? "currentColor" : "none"} />
                </button>
              ))}
            </div>
          ) : (
            <p>
              Reserve this entire harvest for your order.{" "}
              {modal.price
                ? "Total " + money(modal.booking_total_lkr)
                : "Confirm the price with the farmer."}
            </p>
          )}
          <button
            className="btn"
            disabled={booked && !rating}
            onClick={confirm}
          >
            {booked ? "Save rating" : "Confirm booking"}
          </button>
        </Modal>
      )}
    </>
  );
}
