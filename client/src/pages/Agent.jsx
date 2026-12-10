import { useCallback, useEffect, useState } from "react";
import LocationMap from "../components/DistrictMap";
import { useAction } from "../services/useAction";
import { MapPin, Leaf, Star } from "lucide-react";
import {
  Heading,
  Tabs,
  Badge,
  Modal,
  Notice,
  WorkspaceShell,
} from "../components/Workspace";
import {
  getLocalMarketplaceListings,
  getMyLocalOrders,
  money,
  platform,
  updateLocalOrderStatus,
  usePlatform,
  placeLocalOrder,
} from "../services/platform";
import { distance, positions } from "../services/geography";
import { useLanguage } from "../translations/LanguageContext";

const tabKeys = ["available", "myOrders"];

function localListing(row) {
  return {
    ...row,
    id: row.listing_id,
    status: row.status || "AVAILABLE",
    crop: row.crop_type,
    kg: Number(row.quantity_kg),
    price: Number(row.unit_price_lkr),
    remaining_weight_kg: Number(row.remaining_weight_kg ?? row.quantity_kg),
    coordinates:
      row.lat == null || row.lng == null ? null : [Number(row.lat), Number(row.lng)],
    farmer: row.farmer_name,
  };
}

function orderLocation(order) {
  return {
    ...order,
    id: order.order_id,
    crop: order.crop_type,
    remaining_weight_kg: Number(order.ordered_weight_kg),
    coordinates:
      order.lat == null || order.lng == null
        ? null
        : [Number(order.lat), Number(order.lng)],
  };
}

export default function Agent() {
  const { harvests, actor } = usePlatform();
  const [tab, setTab] = useState(tabKeys[0]);
  const [crop, setCrop] = useState("All crops");
  const [district, setDistrict] = useState("All districts");
  const [radius, setRadius] = useState(0);
  const [modal, setModal] = useState(null);
  const [rating, setRating] = useState(0);
  const [orderWeight, setOrderWeight] = useState("");
  const [ordering, setOrdering] = useState(false);
  const [localListings, setLocalListings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [focusedOrder, setFocusedOrder] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState("");
  const [msg, run] = useAction();
  const { t, locale, translateCrop, translateDistrict, translateStatus } =
    useLanguage();

  useEffect(() => {
    if (!actor?.user_id) return undefined;
    let active = true;
    Promise.all([getLocalMarketplaceListings(), getMyLocalOrders()])
      .then(([listings, myOrders]) => {
        if (!active) return;
        setLocalListings(listings.map(localListing));
        setOrders(myOrders);
        setDataError("");
      })
      .catch((error) => {
        if (active) setDataError(error.message);
      })
      .finally(() => {
        if (active) setDataLoading(false);
      });
    return () => {
      active = false;
    };
  }, [actor?.user_id, refreshKey]);

  const tabItems = [
    { value: "available", label: t("agent.tabs.available") },
    { value: "myOrders", label: "My Orders" },
  ];
  const allAvailable = localListings.filter(
    (listing) =>
      listing.status === "AVAILABLE" &&
      listing.remaining_weight_kg > 0 &&
      (!radius ||
        distance(positions[actor?.district], listing.coordinates) <= radius),
  );
  const mapRows = allAvailable.filter(
    (listing) => crop === "All crops" || listing.crop === crop,
  );
  const marketRows = mapRows.filter(
    (listing) =>
      district === "All districts" || listing.district === district,
  );
  const districtOptions = [
    ...new Set(localListings.map((listing) => listing.district).filter(Boolean)),
  ];
  const myOrdersTab = tab === "myOrders";
  const legacyBooked = harvests.filter(
    (harvest) =>
      harvest.status === "BOOKED" &&
      harvest.booked_by_agent_id === actor?.user_id,
  );
  const close = () => setModal(null);
  const refreshLocalData = () => {
    setDataLoading(true);
    setRefreshKey((key) => key + 1);
  };
  const openOrder = useCallback((listing) => {
    setOrderWeight("");
    setModal({ type: "order", listing });
  }, []);

  async function submitOrder(event) {
    event.preventDefault();
    const listing = modal?.listing,
      quantity = Number(orderWeight);
    if (
      !listing ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      quantity > listing.remaining_weight_kg
    )
      return;
    setOrdering(true);
    await run(
      () =>
        placeLocalOrder({
          listing_id: listing.listing_id,
          ordered_weight_kg: quantity,
        }),
      "Local Marketplace order confirmed.",
      () => {
        close();
        refreshLocalData();
        setTab("myOrders");
      },
    );
    setOrdering(false);
  }

  function confirmRating() {
    run(
      () => platform.rate(modal.id, rating),
      t("agent.ratingSaved"),
      close,
    );
  }

  function changeOrderStatus(order, status) {
    run(
      () => updateLocalOrderStatus(order.order_id, status),
      status === "COMPLETED" ? "Order marked completed." : "Order cancelled; stock restored.",
      refreshLocalData,
    );
  }

  const focusedMapRows = focusedOrder ? [orderLocation(focusedOrder)] : [];
  const amount = Number(orderWeight) * Number(modal?.listing?.unit_price_lkr || 0);

  return (
    <>
      <Heading
        className="agent-hero"
        title={t("portals.agent")}
        subtitle={t("agent.subtitle")}
      />
      <WorkspaceShell
        className="agent-workspace-shell"
        header={
          <div className="workspace-shell-tabs">
            <Tabs items={tabItems} value={tab} onChange={setTab} />
          </div>
        }
      >
        <Notice>{dataError || msg}</Notice>

      {myOrdersTab ? (
        <section className="panel agent-orders-panel">
          <div className="row agent-orders-heading">
            <h2>{t("agent.tabs.booked")}</h2>
            {dataLoading && <small>Refreshing orders…</small>}
          </div>
          {focusedOrder && (
            <LocationMap
              listings={focusedMapRows}
              selected={focusedOrder.district || "All districts"}
              onSelect={() => {}}
              districts={focusedOrder.district ? [focusedOrder.district] : []}
              focusedListingId={focusedOrder.order_id}
              mapTitle="Order farm location"
              mapSubtitle={`${focusedOrder.farmer_name || "Farmer"} · ${focusedOrder.farm_address || focusedOrder.district || ""}`}
            />
          )}
          <div className="card-grid agent-orders-grid">
            {orders.map((order) => (
              <article className="item local-order-card" key={order.order_id}>
                <header className="local-order-card-header">
                  <div className="local-order-title">
                    <Leaf size={18} />
                    <div>
                      <h3>{translateCrop(order.crop_type)}</h3>
                      <span>{t("common.gradeLabel", { grade: order.grade })}</span>
                    </div>
                  </div>
                  <Badge status={order.status}>{translateStatus(order.status)}</Badge>
                </header>
                <div className="local-order-summary">
                  <div>
                    <span>{t("agent.orderQuantity")}</span>
                    <strong>
                      {order.ordered_weight_kg} {t("common.kg")}
                    </strong>
                  </div>
                  <div>
                    <span>{t("agent.orderTotal")}</span>
                    <strong>{money(order.total_price_lkr)}</strong>
                  </div>
                </div>
                <dl className="order-farmer-details">
                  <div>
                    <dt>{t("agent.orderFarmer")}</dt>
                    <dd>{order.farmer_name || "—"}</dd>
                  </div>
                  <div>
                    <dt>{t("agent.orderPhone")}</dt>
                    <dd>
                      {order.farmer_phone ? (
                        <a href={`tel:${order.farmer_phone}`}>
                          {order.farmer_phone}
                        </a>
                      ) : (
                        "—"
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>{t("agent.orderFarm")}</dt>
                    <dd>{order.farm_address || "—"}</dd>
                  </div>
                </dl>
                <time className="local-order-date" dateTime={order.created_at || undefined}>
                  {order.created_at
                    ? new Date(order.created_at).toLocaleString(locale)
                    : ""}
                </time>
                <div className="order-card-actions">
                  <div className="order-card-utility-actions">
                    <button
                      className="btn secondary"
                      disabled={order.lat == null || order.lng == null}
                      onClick={() => setFocusedOrder(order)}
                    >
                      <MapPin size={16} />
                      View on Map
                    </button>
                    {order.lat != null && order.lng != null && (
                      <a
                        className="btn secondary"
                        href={`https://www.google.com/maps/dir/?api=1&destination=${order.lat},${order.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Google Maps Directions
                      </a>
                    )}
                  </div>
                  {order.status === "CONFIRMED" && (
                    <div className="order-card-status-actions">
                      <button
                        className="btn order-complete-action"
                        onClick={() => changeOrderStatus(order, "COMPLETED")}
                      >
                        Mark Completed
                      </button>
                      <button
                        className="btn secondary order-cancel-action"
                        onClick={() => changeOrderStatus(order, "CANCELLED")}
                      >
                        Cancel Order
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
          {!orders.length && !dataLoading && <p>No Local Marketplace orders yet.</p>}
          {legacyBooked.length > 0 && (
            <section className="legacy-booked-section">
              <h3>Legacy Booked Lots &amp; Farmer Ratings</h3>
              <div className="card-grid">
                {legacyBooked.map((harvest) => (
                  <article className="item" key={harvest.id}>
                    <div className="row">
                      <Leaf />
                      <Badge status={harvest.status}>
                        {translateStatus(harvest.status)}
                      </Badge>
                    </div>
                    <h3>{translateCrop(harvest.crop)}</h3>
                    <p>
                      <MapPin size={14} />
                      {translateDistrict(harvest.district)} ·{" "}
                      {t("common.gradeLabel", { grade: harvest.grade })}
                    </p>
                    <strong>
                      {harvest.kg} {t("common.kg")} ·{" "}
                      {harvest.price
                        ? money(harvest.price) + "/" + t("common.kg")
                        : t("agent.priceOnRequest")}
                    </strong>
                    <p>{harvest.farmer}</p>
                    {harvest.locked_at && (
                      <small className="lock-stamp">
                        {t("agent.lockedStamp", {
                          date: new Date(harvest.locked_at).toLocaleString(locale),
                        })}
                      </small>
                    )}
                    <button
                      className="btn secondary"
                      onClick={() => {
                        setRating(harvest.rating || 0);
                        setModal({ ...harvest, type: "rating" });
                      }}
                    >
                      {harvest.rating
                        ? t("agent.editRating", { rating: harvest.rating })
                        : t("agent.rateFarmer")}
                    </button>
                  </article>
                ))}
              </div>
            </section>
          )}
        </section>
      ) : (
        <div className="split market-layout">
          <LocationMap
            listings={mapRows}
            selected={district}
            onSelect={setDistrict}
            onOrder={openOrder}
            districts={districtOptions}
          />
          <section className="panel">
            <div className="row">
              <h2>{t("agent.tabs.available")}</h2>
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
                  onChange={(event) => {
                    setRadius(+event.target.value);
                    setDistrict("All districts");
                  }}
                >
                  {[0, 25, 50, 100, 200].map((km) => (
                    <option value={km} key={km}>
                      {km
                        ? t("agent.distanceKm", { km })
                        : t("agent.anyDistance")}
                    </option>
                  ))}
                </select>
              </label>
              <select
                aria-label={t("agent.filterByCrop")}
                value={crop}
                onChange={(event) => {
                  setCrop(event.target.value);
                  setDistrict("All districts");
                }}
              >
                <option value="All crops">{t("common.allCrops")}</option>
                {[...new Set(allAvailable.map((listing) => listing.crop))].map(
                  (value) => (
                    <option key={value} value={value}>
                      {translateCrop(value)}
                    </option>
                  ),
                )}
              </select>
            </div>
            {dataLoading && <p>Loading available listings…</p>}
            <div className="card-grid">
              {marketRows.map((harvest) => (
                <article className="item" key={harvest.id}>
                  <div className="row">
                    <Leaf />
                    <Badge status={harvest.status}>AVAILABLE</Badge>
                  </div>
                  <h3>{translateCrop(harvest.crop)}</h3>
                  <p>
                    <MapPin size={14} />
                    {translateDistrict(harvest.district)} ·{" "}
                    {t("common.gradeLabel", { grade: harvest.grade })}
                  </p>
                  <strong>
                    {harvest.remaining_weight_kg} kg remaining ·{" "}
                    {money(harvest.price)}/{t("common.kg")}
                  </strong>
                  <p>
                    {harvest.farmer_name || "Farmer"} ·{" "}
                    {harvest.farmer_phone ? (
                      <a href={`tel:${harvest.farmer_phone}`}>
                        {harvest.farmer_phone}
                      </a>
                    ) : (
                      "No phone listed"
                    )}
                  </p>
                  <button className="btn" onClick={() => openOrder(harvest)}>
                    Order / Select
                  </button>
                </article>
              ))}
            </div>
            {!marketRows.length && !dataLoading && (
              <p>No available local listings match these filters.</p>
            )}
          </section>
        </div>
      )}

      {modal?.type === "order" && (
        <Modal title="Place Local Marketplace Order" onClose={close}>
          <div className="stack">
            <p>
              {translateCrop(modal.listing.crop)} · Grade {modal.listing.grade}
              <br />
              {modal.listing.remaining_weight_kg} kg available at{" "}
              {money(modal.listing.price)}/kg
            </p>
            <Notice>{msg}</Notice>
            <form className="stack" onSubmit={submitOrder}>
              <label className="field">
                <span>Order weight (kg)</span>
                <input
                  autoFocus
                  required
                  type="number"
                  min="0.01"
                  max={modal.listing.remaining_weight_kg}
                  step="0.01"
                  value={orderWeight}
                  onChange={(event) => setOrderWeight(event.target.value)}
                />
              </label>
              <p className="order-total">
                Estimated total: <strong>{money(Number.isFinite(amount) ? amount : 0)}</strong>
              </p>
              <button
                className="btn"
                type="submit"
                disabled={
                  ordering ||
                  !Number.isFinite(Number(orderWeight)) ||
                  Number(orderWeight) <= 0 ||
                  Number(orderWeight) > modal.listing.remaining_weight_kg
                }
              >
                {ordering ? "Submitting…" : "Confirm Order"}
              </button>
            </form>
          </div>
        </Modal>
      )}
      {modal?.type === "rating" && (
        <Modal title={t("agent.rateFarmer")} onClose={close}>
          <p>
            {translateCrop(modal.crop)} · {modal.kg} {t("common.kg")} ·{" "}
            {modal.farmer}
          </p>
          <div className="stars">
            {[1, 2, 3, 4, 5].map((number) => (
              <button
                key={number}
                aria-label={t("agent.starsAria", { count: number })}
                aria-pressed={rating === number}
                onClick={() => setRating(number)}
              >
                <Star fill={number <= rating ? "currentColor" : "none"} />
              </button>
            ))}
          </div>
          <button className="btn" disabled={!rating} onClick={confirmRating}>
            {t("agent.saveRating")}
          </button>
        </Modal>
      )}
      </WorkspaceShell>
    </>
  );
}
