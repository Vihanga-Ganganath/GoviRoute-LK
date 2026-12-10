import HubMap from "../components/HubMap";
import LocationPicker from "../components/LocationPicker";
import { useAction } from "../services/useAction";
import { useState } from "react";
import {
  Tractor,
  Users,
  Plus,
  Search,
  MapPin,
  CalendarDays,
  Clock,
  CircleCheck,
  Package,
  Wheat,
  PackageCheck,
  Scale,
  Globe2,
  ArrowUpRight,
  Store,
  Layers,
  CalendarCheck,
  Sprout,
  Ship,
  ShieldCheck,
  ArrowRight
} from "lucide-react";
import {
  Heading,
  Tabs,
  Field,
  Modal,
  Badge,
  Notice,
  WorkspaceShell,
} from "../components/Workspace";
import {
  usePlatform,
  platform,
  money,
  contributionPayouts,
} from "../services/platform";
import { crops, positions, hubs, hubCatalog, nearestHub } from "../services/geography";
import { useLanguage } from "../translations/LanguageContext";

const tabKeys = ["register", "listings", "resources"];
function Register({ run, onSaved }) {
  const { actor, harvests } = usePlatform();
  const { t, translateCrop, translateDistrict, translateHub } = useLanguage();
  const homeDistrict = positions[actor?.district] ? actor.district : "Matale";
  const [channel, setChannel] = useState("Local Marketplace"),
    [district, setDistrict] = useState(homeDistrict),
    [coordinates, setCoordinates] = useState(positions[homeDistrict]);
  const local = channel === "Local Marketplace";
  const channelItems = [
    { value: "Local Marketplace", label: t("channels.Local Marketplace") },
    { value: "Export Hub", label: t("channels.Export Hub") },
  ];
  function chooseChannel(value) {
    const nextDistrict =
      value === "Export Hub" ? nearestHub(district) : homeDistrict;
    setChannel(value);
    setDistrict(nextDistrict);
    if (value === "Local Marketplace")
      setCoordinates(positions[nextDistrict]);
  }
  function chooseDistrict(value) {
    setDistrict(value);
    if (local) setCoordinates(positions[value]);
  }
  function submit(e) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    run(
      () =>
        platform.register({
          crop: d.crop,
          kg: Number(d.kg),
          price: Number(d.price || 0),
          district: d.district,
          coordinates: local ? coordinates : positions[d.district],
          farm_address: d.farm_address,
          channel,
        }),
      t("farmer.register.submittedMessage"),
      onSaved,
    );
  }
  return (
    <section className={local ? "harvest-register-layout" : "harvest-register-layout hub-split"}>
  <div className="panel form-panel harvest-register-form">

  {/* Harvest registration header */}
  <div className="harvest-form-header">
    <div className="harvest-form-icon">
      <Sprout size={28} />
    </div>

    <div>
      <h2>{t("farmer.register.title")}</h2>
      <p>{t("farmer.register.subtitle")}</p>
    </div>
  </div>

  <div className="harvest-channel-grid">
    {channelItems.map((item) => (
      <button
        key={item.value}
        type="button"
        aria-pressed={channel === item.value}
        className={`harvest-channel-card ${
          channel === item.value ? "selected" : ""
        }`}
        onClick={() => chooseChannel(item.value)}
      >
        <div className="harvest-channel-icon">
          {item.value === "Local Marketplace" ? (
            <Store size={24} />
          ) : (
            <Ship size={24} />
          )}
        </div>

        <span>{item.label}</span>

        <div className="harvest-channel-check">
          {channel === item.value && (
            <CircleCheck size={20} />
          )}
        </div>
      </button>
    ))}
  </div>

  {/* Harvest information form */}
  <form
    onSubmit={submit}
    className="form-grid harvest-details-grid"
    key={channel}
  >
    <Field label={t("farmer.register.crop")}>
      <select name="crop">
        {(local ? crops : crops.slice(4)).map((c) => (
          <option key={c} value={c}>
            {translateCrop(c)}
          </option>
        ))}
      </select>
    </Field>

    <Field label={t("farmer.register.weight")}>
      <input
        required
        type="number"
        min=".01"
        max="100000"
        step=".01"
        name="kg"
        placeholder="0.00"
      />
    </Field>

    <Field
      label={
        local
          ? t("farmer.register.district")
          : t("farmer.register.exportHub")
      }
    >
      <select
        name="district"
        value={district}
        onChange={(e) => chooseDistrict(e.target.value)}
      >
        {Object.keys(local ? positions : hubs).map((d) => (
          <option key={d} value={d}>
            {local
              ? translateDistrict(d)
              : translateHub(hubs[d])}
          </option>
        ))}
      </select>
    </Field>

    {local && (
      <>
        <Field label={t("farmer.register.price")}>
          <input
            name="price"
            required
            type="number"
            min=".01"
            step=".01"
            placeholder="0.00"
          />
        </Field>
        {[
          ["Latitude", t("farmer.register.latitude")],
          ["Longitude", t("farmer.register.longitude")],
        ].map(([nameKey, label], i) => (
          <Field label={label} key={nameKey + district}>
            <input
              name={nameKey.toLowerCase()}
              required
              type="number"
              step="any"
              min={i ? -180 : -90}
              max={i ? 180 : 90}
              value={coordinates[i]}
              onChange={(event) =>
                setCoordinates((current) =>
                  current.map((value, index) =>
                    index === i ? Number(event.target.value) : value,
                  ),
                )
              }
            />
          </Field>
        ))}
        <Field label="Farm Address">
          <input name="farm_address" maxLength="500" />
        </Field>
        <LocationPicker
          district={district}
          coordinates={coordinates}
          onChange={setCoordinates}
        />
      </>
    )}

    {/* Nearest consolidation hub */}
    {local && (
      <div className="full harvest-hub-hint">
        <div className="harvest-hub-icon">
          <MapPin size={22} />
        </div>

        <span>
          {t("farmer.register.nearestHubHint", {
            hub: translateHub(hubs[nearestHub(district)]),
          })}
        </span>
      </div>
    )}

    {/* Submit harvest for quality verification */}
    <div className="full">
      <button
        type="submit"
        className="btn harvest-submit-btn"
        disabled={!actor}
      >
        <ShieldCheck size={21} />

        <span>
          {t("farmer.register.submitForQa")}
        </span>

        <ArrowRight size={20} />
      </button>
    </div>
  </form>
</div>
    {/* Visual introduction to the harvest journey */}
    {local ? <aside className="harvest-journey">
      <div className="harvest-journey-content">
        <span className="harvest-journey-eyebrow">
          {t("farmer.register.journeyEyebrow")}
        </span>

        <h2>{t("farmer.register.journeyTitle")}</h2>

        <p>{t("farmer.register.journeyText")}</p>

        <div className="harvest-journey-steps">
          <span>{t("farmer.register.step1")}</span>
          <span>{t("farmer.register.step2")}</span>
          <span>{t("farmer.register.step3")}</span>
        </div>
      </div>
    </aside> : <HubMap record={hubCatalog.find(h => h.town === district)} farms={harvests.filter(h => h.farmer_id === actor?.user_id)} directions />}
  </section>
  );
}
function Listings({ harvests, lots, actor, run }) {
  const { t, translateCrop, translateChannel, translateStatus } = useLanguage();
  // Retrieve harvests belonging to the current farmer
  const myHarvests = harvests.filter(
    (h) => actor && h.farmer_id === actor.user_id
  );

  // Calculate portfolio summary metrics
  const exportContributions = myHarvests.filter(
    (h) => h.channel === "Export Hub" && h.grade !== "B"
  ).length;

  const totalWeight = myHarvests.reduce(
    (total, h) => total + Number(h.kg || 0),
    0
  );

  const journeySteps = t("farmer.listings.steps");

  return (
    <section className="panel harvest-portfolio">

      {/* Portfolio introduction */}
      <div className="portfolio-header">
        <span className="portfolio-eyebrow">
          {t("farmer.listings.eyebrow")}
        </span>

        <h2>{t("farmer.listings.title")}</h2>

        <p>{t("farmer.listings.subtitle")}</p>
      </div>

      {/* Portfolio summary cards */}
      <div className="portfolio-summary">

        <article className="portfolio-stat portfolio-stat-green">
          <div className="portfolio-stat-icon">
            <Wheat size={24} />
          </div>
          <span>{t("farmer.listings.totalListings")}</span>
          <strong>
            {String(myHarvests.length).padStart(2, "0")}
          </strong>
        </article>

        <article className="portfolio-stat portfolio-stat-gold">
          <div className="portfolio-stat-icon">
            <PackageCheck size={24} />
          </div>
          <span>{t("farmer.listings.exportContributions")}</span>
          <strong>
            {String(exportContributions).padStart(2, "0")}
          </strong>
        </article>

        <article className="portfolio-stat portfolio-stat-blue">
          <div className="portfolio-stat-icon">
            <Scale size={24} />
          </div>
          <span>{t("farmer.listings.totalWeight")}</span>
          <strong>
            {totalWeight.toLocaleString()} {t("common.kg")}
          </strong>
        </article>

      </div>

      {/* Harvest activity heading */}
      <div className="portfolio-activity-header">
        <div>
          <h3>{t("farmer.listings.activityTitle")}</h3>
          <p>{t("farmer.listings.activitySubtitle")}</p>
        </div>

        <span className="portfolio-count">
          {t("farmer.listings.listingsCount", { count: myHarvests.length })}
        </span>
      </div>

      {/* Harvest portfolio cards */}
      <div className="portfolio-grid">

        {myHarvests.map((h) => {
          // Preserve the existing harvest progress logic
          const stage =
            h.status === "PENDING_QA"
              ? 0
              : h.status === "AVAILABLE" ||
                  (h.status === "POOLED" &&
                    h.payout_status === "PENDING_SALE")
                ? 1
                : 2;

          const destination =
            h.channel === "Export Hub" && h.grade === "B"
              ? "Local Distribution"
              : h.channel;

          return (
            <article className={destination === "Export Hub" ? "portfolio-card hub-split" : "portfolio-card"} key={h.id}>
              <div>

              {/* Harvest identity and current status */}
              <div className="portfolio-card-header">

                <div className="portfolio-crop-icon">
                 <Wheat size={28} />
                </div>

                <div className="portfolio-crop-info">
                  <h3>{translateCrop(h.crop)}</h3>

                  <p>
                    <Globe2 size={15} />
                    {translateChannel(destination)}
                  </p>
                </div>

                <div className="portfolio-card-status">
                  <Badge status={h.status}>{translateStatus(h.status)}</Badge>
                  <strong>
                    {h.kg} {t("common.kg")}
                  </strong>
                </div>

              </div>

              {/* Visual harvest progress indicator */}
              <div className="portfolio-journey">

                <span className="portfolio-section-label">
                  {t("farmer.listings.journeyLabel")}
                </span>

                <div className="portfolio-steps">
                  {journeySteps.map(
                    (label, i) => (
                      <div
                        key={i}
                        className={`portfolio-step ${
                          i <= stage ? "complete" : ""
                        }`}
                      >
                        <div className="portfolio-step-circle">
                          {i <= stage ? (
                            <CircleCheck size={19} />
                          ) : (
                            <span>{i + 1}</span>
                          )}
                        </div>

                        <span>{label}</span>
                      </div>
                    )
                  )}
                </div>

              </div>

              {/* Preserve existing contribution and payout calculations */}
              <div className="portfolio-payout">

                <span className="portfolio-section-label">
                  {h.channel === "Local Marketplace"
                    ? t("farmer.listings.localPayoutLabel")
                    : t("farmer.listings.poolPayoutLabel")}
                </span>

                {h.channel === "Local Marketplace" ? (
                  h.allocated_payout_lkr != null ? (
                    <p>
                      <strong>{money(h.allocated_payout_lkr)}</strong> ·{" "}
                      {t("farmer.listings.payoutAllocated")}
                    </p>
                  ) : h.status === "AVAILABLE" && !h.price ? (
                      <form onSubmit={e => {
                        e.preventDefault();
                        const price = new FormData(e.currentTarget).get("price");
                        run(() => platform.priceListing(h.id, price), t("farmer.listings.priceSaved"));
                      }}>
                        <Field label={t("farmer.listings.pricePerKg")}><input name="price" type="number" min="0.01" max="99999999.99" step="0.01" required /></Field>
                        <button className="btn">{t("farmer.listings.setPriceBtn")}</button>
                      </form>
                    ) : <p>{t("farmer.listings.awaitingBooking")}</p>
                ) : h.status === "POOLED"
                  ? lots
                      .filter((l) =>
                        l.contributions.some(
                          (c) => c.harvestId === h.id
                        )
                      )
                      .map((l) => {
                        const part = contributionPayouts(
                          l,
                          l.sale || 0,
                          l.fee || 0
                        ).find((r) => r.harvestId === h.id);

                        if (!part) return null;

                       return (
  <div className="portfolio-payout-item" key={l.id}>
    {/* Display the farmer's contribution share */}
    <div className="portfolio-share-visual">
      <div
        className="portfolio-share-ring"
        style={{
          "--share": `${Math.max(
            0,
            Math.min(100, part.share * 100)
          )}%`,
        }}
      >
        <div className="portfolio-ring-center">
          <strong>
            {(part.share * 100).toFixed(1)}%
          </strong>
          <span>{t("farmer.listings.poolShare")}</span>
        </div>
      </div>

      <div className="portfolio-share-info">
        <span>{t("farmer.listings.exportContribution")}</span>
        <h4>
          {t("farmer.listings.cropLot", {
            crop: translateCrop(l.crop),
          })}
        </h4>

        <div className="portfolio-payout-status">
          <Clock size={15} />
          {l.sale
            ? money(part.amount)
            : t("farmer.listings.awaitingSale")}
        </div>
      </div>
    </div>
  </div>



);
})
: <p>—</p>}

</div>
              </div>
              {destination === "Export Hub" && (
                <HubMap record={h} farms={myHarvests} directions />
              )}

            </article>
          );
        })}

      </div>

      {/* Empty portfolio state */}
      {myHarvests.length === 0 && (
        <div className="portfolio-empty">
          <Wheat size={38} />
          <h3>{t("farmer.listings.emptyTitle")}</h3>
          <p>{t("farmer.listings.emptySubtitle")}</p>
        </div>
      )}

    </section>
  );
}

function Resources({ state, run }) {
  const {
    t,
    locale,
    translateDistrict,
    translateResourceType,
    translateUnit,
    translateStatus,
    translateMessage,
  } = useLanguage();
  const [activeTab, setActiveTab] = useState("marketplace");
  // Manage the resource availability calendar
 const [availabilityModal, setAvailabilityModal] = useState(null);

// Manage the currently displayed calendar month
const [calendarMonth, setCalendarMonth] = useState(
  () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
);
  const [cancelBookingModal, setCancelBookingModal] = useState(null);
  const [editResourceModal, setEditResourceModal] = useState(null);// Manage the edit resource modal and submission state
  const [editResourceError, setEditResourceError] = useState("");
  const [isUpdatingResource, setIsUpdatingResource] = useState(false);
  // Manage the delete resource modal and submission state
  const [deleteResourceModal, setDeleteResourceModal] = useState(null);
  const [deleteResourceError, setDeleteResourceError] = useState("");
  const [isDeletingResource, setIsDeletingResource] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);
  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingFilter, setBookingFilter] = useState("all");
  // Manage search and status filters for incoming bookings
  const [incomingSearch, setIncomingSearch] = useState("");
  const [incomingFilter, setIncomingFilter] = useState("all");
  const myBookings = state.bookings.filter(
  (b) => state.actor && b.farmer_id === state.actor.user_id);
  const myResources = state.resources.filter(
  (r) => state.actor && r.owner_id === state.actor.user_id);

// Retrieve bookings made by other farmers for owned resources
const incomingBookings = state.bookings.filter(
  (b) =>
    state.actor &&
    b.booking_id &&
    b.farmer_id !== state.actor.user_id &&
    myResources.some((r) => r.id === b.resourceId)
);
  const totalResources = myResources.length;

const availableResources = myResources.filter(
  (r) => r.is_available
).length;

const unavailableResources = myResources.filter(
  (r) => !r.is_available
).length;

const bookingToday = new Date().toLocaleDateString("en-CA", {
  timeZone: "Asia/Colombo",
});
// Calculate incoming booking summary counts
const totalIncomingBookings = incomingBookings.length;

const upcomingIncomingBookings = incomingBookings.filter(
  (b) => b.start > bookingToday && b.status === "CONFIRMED"
).length;

const completedIncomingBookings = incomingBookings.filter(
  (b) =>
    b.status === "COMPLETED" ||
    (b.end < bookingToday && b.status === "CONFIRMED")
).length;
// Filter incoming bookings by search text and booking status
const filteredIncomingBookings = incomingBookings.filter((b) => {
  const resource = myResources.find(
    (r) => r.id === b.resourceId
  );

  const farmer = state.users.find(
    (u) => u.user_id === b.farmer_id
  );

  const searchText = incomingSearch.toLowerCase().trim();

  // Match resource details and farmer name
  const matchesSearch = [
    resource?.name,
    resource?.district,
    resource?.type,
    farmer?.full_name,
  ].some((value) =>
    (value || "").toLowerCase().includes(searchText)
  );

  // Match the selected booking status
  const matchesFilter =
    incomingFilter === "all" ||
    (incomingFilter === "upcoming" &&
      b.start > bookingToday &&
      b.status === "CONFIRMED") ||
    (incomingFilter === "ongoing" &&
      b.start <= bookingToday &&
      b.end >= bookingToday &&
      b.status === "CONFIRMED") ||
    (incomingFilter === "completed" &&
      (b.status === "COMPLETED" ||
        (b.end < bookingToday &&
          b.status === "CONFIRMED"))) ||
    (incomingFilter === "cancelled" &&
      b.status === "CANCELLED");

  return matchesSearch && matchesFilter;
});
const totalBookings = myBookings.length;

const upcomingBookings = myBookings.filter(
  (b) => b.start > bookingToday && b.status === "CONFIRMED"
).length;

const completedBookings = myBookings.filter(
  (b) => b.end < bookingToday && b.status === "CONFIRMED"
).length;

const filteredBookings = myBookings.filter((b) => {
  const resource = state.resources.find(
    (r) => r.id === b.resourceId
  );

  const searchText = bookingSearch.toLowerCase().trim();

  const matchesSearch = [
    resource?.name,
    resource?.district,
    resource?.type,
  ].some((value) =>
    (value || "").toLowerCase().includes(searchText)
  );

  const matchesFilter =
    bookingFilter === "all" ||
    (bookingFilter === "upcoming" &&
      b.start > bookingToday &&
      b.status === "CONFIRMED") ||
    (bookingFilter === "ongoing" &&
      b.start <= bookingToday &&
      b.end >= bookingToday &&
      b.status === "CONFIRMED") ||
    (bookingFilter === "completed" &&
      b.end < bookingToday &&
      b.status === "CONFIRMED")||
    (bookingFilter === "cancelled" && b.status === "CANCELLED")

  return matchesSearch && matchesFilter;
});


  const [modal, setModal] = useState(null),
    [district, setDistrict] = useState("All districts"),
    [type, setType] = useState("All types"),
    [search, setSearch] = useState(""),
    [start, setStart] = useState(""),
    [end, setEnd] = useState(""),
    [hours, setHours] = useState(1),
    [error, setError] = useState("");
  const [today] = useState(() =>
    new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" }),
  );
  const resources = state.resources.filter(
    (r) =>
      (district === "All districts" || r.district === district) &&
      (type === "All types" || r.type === type)&&
      r.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  async function submit(e) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (modal === "new")
        await platform.addResource({
          ...d,
          name: d.name.trim(),
          rate: Number(d.rate),
        });
      else await platform.reserve(modal.id, d.start, d.end, hours);
      run(
        () => {},
        modal === "new"
          ? t("farmer.resources.formModal.listedMsg")
          : t("farmer.resources.formModal.bookedMsg"),
      );
      setModal(null);
    } catch (err) {
      setError(err.message);
    }
  }
  // Open the edit modal with the selected resource details
function openEditResource(resource) {
  setEditResourceError("");
  setEditResourceModal(resource);
}

// Submit updated resource details to the backend
async function handleEditResource(e) {
  e.preventDefault();

  if (!editResourceModal || isUpdatingResource) return;

  const details = Object.fromEntries(
    new FormData(e.currentTarget)
  );

  setEditResourceError("");
  setIsUpdatingResource(true);

  try {
    await platform.updateResource(editResourceModal.id, {
      ...details,
      name: details.name.trim(),
      rate: Number(details.rate),
    });

    // Display a success message and close the modal
    run(() => {}, t("farmer.resources.editModal.successMsg"));
    setEditResourceModal(null);

  } catch (err) {
    // Display errors without closing the modal
    setEditResourceError(err.message);

  } finally {
    setIsUpdatingResource(false);
  }
}

// Open the delete confirmation modal
function openDeleteResource(resource) {
  setDeleteResourceError("");
  setDeleteResourceModal(resource);
}

// Delete the selected resource and refresh the resource list
async function handleDeleteResource() {
  if (!deleteResourceModal || isDeletingResource) return;

  setIsDeletingResource(true);
  setDeleteResourceError("");

  try {
    await platform.deleteResource(deleteResourceModal.id);

    run(() => {}, t("farmer.resources.deleteModal.successMsg"));

    setDeleteResourceModal(null);
  } catch (err) {
    setDeleteResourceError(err.message);
  } finally {
    setIsDeletingResource(false);
  }
}
   async function handleResourceAvailability(r) {
  try {
    await platform.updateResourceAvailability(
      r.id,
      !r.is_available
    );

    run(
      () => {},
      r.is_available
        ? t("farmer.resources.myResources.markedUnavailable")
        : t("farmer.resources.myResources.markedAvailable")
    );
  } catch (err) {
    window.alert(translateMessage(err.message));
  }
}
  async function handleCancelBooking() {
  if (!cancelBookingModal || isCancelling) return;

  setCancelError("");
  setIsCancelling(true);

  try {
    await platform.cancelBooking(cancelBookingModal.booking_id);

    run(() => {}, t("farmer.resources.cancelModal.successMsg"));

    setCancelBookingModal(null);
  } catch (err) {
    setCancelError(err.message);
  } finally {
  setIsCancelling(false);
}
}

// Open the availability calendar for the selected resource
function openAvailability(resource) {
  const now = new Date();

  setCalendarMonth(
    new Date(now.getFullYear(), now.getMonth(), 1)
  );

  setAvailabilityModal(resource);
}
// Navigate between calendar months
function changeCalendarMonth(direction) {
  setCalendarMonth((previous) =>
    new Date(
      previous.getFullYear(),
      previous.getMonth() + direction,
      1
    )
  );
}

// Format a calendar date without UTC conversion
function formatCalendarDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Determine the availability status of a calendar date
function getCalendarDayStatus(date) {
  const dateString = formatCalendarDate(date);

  const currentDate = new Date().toLocaleDateString(
    "en-CA",
    { timeZone: "Asia/Colombo" }
  );

  if (dateString < currentDate) {
    return "past";
  }

  if (!availabilityModal?.is_available) {
    return "unavailable";
  }

  const isBooked = state.bookings.some(
    (b) =>
      b.resourceId === availabilityModal.id &&
      b.status !== "CANCELLED" &&
      dateString >= b.start &&
      dateString <= b.end
  );

  return isBooked ? "booked" : "available";
}
  
  function open(value) {
    setStart("");
    setEnd("");
    setHours(1);
    setError("");
    setModal(value);
  }
 return (
  <section className="panel resource-hub">

    {/* Compact resource marketplace header */}
<div className="resource-compact-header">
  <div className="resource-heading-group">
    <div className="resource-heading-icon">
      <Tractor size={26} />
    </div>

    <div className="resource-heading-text">
      <h2>{t("farmer.resources.title")}</h2>
      <p>{t("farmer.resources.subtitle")}</p>
    </div>
  </div>

  <button
    type="button"
    className="resource-compact-list-btn"
    onClick={() => open("new")}
  >
    <Plus size={19} />
    {t("farmer.resources.listResourceBtn")}
  </button>
</div>

{/* Resource hub navigation tabs */}
<div className="resource-tabs">
  <button
    type="button"
    className={activeTab === "marketplace" ? "active" : ""}
    onClick={() => setActiveTab("marketplace")}
  >
    <Store size={20} />
    <span>{t("farmer.resources.tabs.marketplace")}</span>
  </button>

  <button
    type="button"
    className={activeTab === "bookings" ? "active" : ""}
    onClick={() => setActiveTab("bookings")}
  >
    <CalendarDays size={20} />
    <span>{t("farmer.resources.tabs.bookings")}</span>
  </button>

  <button
    type="button"
    className={activeTab === "myResources" ? "active" : ""}
    onClick={() => setActiveTab("myResources")}
  >
    <Layers size={20} />
    <span>{t("farmer.resources.tabs.myResources")}</span>
  </button>

  <button
    type="button"
    className={activeTab === "incoming" ? "active" : ""}
    onClick={() => setActiveTab("incoming")}
  >
    <CalendarCheck size={20} />
    <span>{t("farmer.resources.tabs.incoming")}</span>
  </button>
</div>
     {activeTab === "marketplace" && (
  <>
      <div className="filters">
  <div className="resource-search">
    <Search size={20} className="resource-search-icon" />
    <input
      type="search"
      placeholder={t("farmer.resources.searchPlaceholder")}
      aria-label={t("farmer.resources.searchAriaLabel")}
      value={search}
      onChange={(e) => setSearch(e.target.value)}
    />
  </div>
        <select
          aria-label={t("farmer.resources.districtAriaLabel")}
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
        >
          <option value="All districts">{t("common.allDistricts")}</option>
          {Object.keys(positions).map((d) => (
            <option key={d} value={d}>
              {translateDistrict(d)}
            </option>
          ))}
        </select>
        <select
          aria-label={t("farmer.resources.typeAriaLabel")}
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="All types">{t("common.allTypes")}</option>
          {["Equipment", "Labour"].map((rt) => (
            <option key={rt} value={rt}>
              {translateResourceType(rt)}
            </option>
          ))}
        </select>
      </div>


      {/* Display resources using marketplace cards */}
<div className="marketplace-grid">
  {resources.map((r) => {
    // Retrieve the resource owner
    const ownerName =
      state.users.find(
        (u) => u.user_id === r.owner_id
      )?.full_name || t("farmer.resources.defaultOwner");

    // Retrieve non-cancelled resource bookings
    const resourceBookings = state.bookings.filter(
      (b) =>
        b.resourceId === r.id &&
        b.status !== "CANCELLED"
    );

    const isEquipment = r.type === "Equipment";

    return (
      <article
        className={`marketplace-card ${
          isEquipment ? "equipment" : "labour"
        }`}
        key={r.id}
      >
        {/* Resource category and availability */}
        <div className="marketplace-card-top">
          <div className="marketplace-card-icon">
            {isEquipment ? (
              <Tractor size={26} />
            ) : (
              <Users size={26} />
            )}
          </div>

          <span
            className={`marketplace-status ${
              r.is_available
                ? "available"
                : "unavailable"
            }`}
          >
            <i />
            {r.is_available
              ? t("farmer.resources.available")
              : t("farmer.resources.unavailable")}
          </span>
        </div>

        {/* Resource identity and location */}
        <div className="marketplace-card-info">
          <span className="marketplace-category">
            {translateResourceType(r.type)}
          </span>

          <h3>{r.name}</h3>

          <p className="marketplace-location">
            <MapPin size={15} />
            {translateDistrict(r.district)}
          </p>
        </div>

        {/* Resource owner information */}
        <div className="marketplace-owner">
          <div className="marketplace-owner-avatar">
            {ownerName.charAt(0).toUpperCase()}
          </div>

          <div>
            <span>{t("farmer.resources.listedBy")}</span>
            <strong>{ownerName}</strong>
          </div>
        </div>

        {/* Resource rental price */}
        <div className="marketplace-price">
          <span>{t("farmer.resources.rentalRate")}</span>

          <div>
            <strong>{money(r.rate)}</strong>
            <small> / {translateUnit(r.unit)}</small>
          </div>
        </div>
         
         {/* Open the resource availability calendar */}
<button
  type="button"
  className="marketplace-availability-btn"
  onClick={() => openAvailability(r)}
>
  <CalendarDays size={18} />
  <span>{t("farmer.resources.viewAvailability")}</span>
  <ArrowUpRight size={16} />
</button>

        {/* Preserve the existing booking action */}
        <button
          type="button"
          className="marketplace-book-btn"
          onClick={() => open(r)}
          disabled={!r.is_available}
        >
          <span>{t("farmer.resources.bookResource")}</span>
          <span aria-hidden="true">→</span>
        </button>

        
      </article>
    );
  })}
</div>
      {!resources.length && <p>{t("farmer.resources.noMatchingResources")}</p>}
        </>
)}
{/* Resource availability calendar modal */}
{availabilityModal && (
  <div
    className="availability-overlay"
    onClick={() => setAvailabilityModal(null)}
  >
    <div
      className="availability-modal"
      role="dialog"
      aria-modal="true"
      aria-label={t("farmer.resources.calendar.ariaLabel")}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Calendar header */}
      <div className="availability-header">
        <div>
          <span className="availability-subtitle">
            {t("farmer.resources.calendar.subtitle")}
          </span>

          <h2>{availabilityModal.name}</h2>

          <p>
            {money(availabilityModal.rate)} /{" "}
            {translateUnit(availabilityModal.unit)}
          </p>
        </div>

        <button
          type="button"
          className="availability-close"
          aria-label={t("farmer.resources.calendar.closeAriaLabel")}
          onClick={() => setAvailabilityModal(null)}
        >
          ×
        </button>
      </div>

      {/* Calendar month navigation */}
      <div className="availability-navigation">
        <button
          type="button"
          aria-label={t("farmer.resources.calendar.prevMonthAriaLabel")}
          onClick={() => changeCalendarMonth(-1)}
        >
          ‹
        </button>

        <h3>
          {calendarMonth.toLocaleDateString(locale, {
            month: "long",
            year: "numeric",
          })}
        </h3>

        <button
          type="button"
          aria-label={t("farmer.resources.calendar.nextMonthAriaLabel")}
          onClick={() => changeCalendarMonth(1)}
        >
          ›
        </button>
      </div>

      {/* Calendar weekdays */}
      <div className="availability-calendar-grid">
        {t("farmer.resources.calendar.weekdays").map(
          (day, idx) => (
            <div
              className="availability-weekday"
              key={idx}
            >
              {day}
            </div>
          )
        )}

        {/* Empty cells before the first day */}
        {Array.from({
          length: (calendarMonth.getDay() + 6) % 7,
        }).map((_, index) => (
          <div key={`empty-${index}`} />
        ))}

        {/* Generate calendar dates */}
        {Array.from({
          length: new Date(
            calendarMonth.getFullYear(),
            calendarMonth.getMonth() + 1,
            0
          ).getDate(),
        }).map((_, index) => {
          const date = new Date(
            calendarMonth.getFullYear(),
            calendarMonth.getMonth(),
            index + 1
          );

          const status = getCalendarDayStatus(date);
          // Check whether the calendar date is today
const isToday =
  formatCalendarDate(date) ===
  new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Colombo",
  });

          return (
            <div
              key={formatCalendarDate(date)}
              className={`availability-day ${status} ${isToday ? "today" : ""}`}
              title={`${formatCalendarDate(date)}: ${t(`farmer.resources.calendar.statuses.${status}`)}`}
            >
              {index + 1}
              {isToday && (
  <small className="availability-today-label">
    {t("farmer.resources.calendar.today")}
  </small>
)}
            </div>
          );
        })}
      </div>

      {/* Calendar status legend */}
      <div className="availability-legend">
        <span>
          <i className="available" />
          {t("farmer.resources.calendar.statuses.available")}
        </span>

        <span>
          <i className="booked" />
          {t("farmer.resources.calendar.statuses.booked")}
        </span>

        <span>
          <i className="past" />
          {t("farmer.resources.calendar.statuses.past")}
        </span>

        <span>
          <i className="unavailable" />
          {t("farmer.resources.calendar.statuses.unavailable")}
        </span>
      </div>

      {/* Calendar information */}
      <div className="availability-note">
        <CalendarDays size={18} />

        <p>{t("farmer.resources.calendar.note")}</p>
      </div>

      {/* Close the calendar */}
      <button
        type="button"
        className="availability-done"
        onClick={() => setAvailabilityModal(null)}
      >
        {t("farmer.resources.calendar.done")}
      </button>
    </div>
  </div>
)}

{activeTab === "bookings" && (
  <div className="my-bookings">
    <h3>{t("farmer.resources.bookings.title")}</h3>
    <p>{t("farmer.resources.bookings.subtitle")}</p>

<div className="booking-summary">
  <div className="booking-summary-card">
    <CalendarDays size={24} />
    <span>{t("farmer.resources.bookings.totalBookings")}</span>
    <strong>{totalBookings}</strong>
  </div>

  <div className="booking-summary-card">
    <Clock size={24} />
    <span>{t("farmer.resources.bookings.upcoming")}</span>
    <strong>{upcomingBookings}</strong>
  </div>

  <div className="booking-summary-card">
    <CircleCheck size={24} />
    <span>{t("farmer.resources.bookings.completed")}</span>
    <strong>{completedBookings}</strong>
  </div>
</div>


    {myBookings.length === 0 && (
      <p>{t("farmer.resources.bookings.empty")}</p>
    )}
    <div className="booking-toolbar">
  <h3>{t("farmer.resources.bookings.historyTitle")}</h3>

  <div className="booking-filters">
    <div className="resource-search">
      <Search size={20} className="resource-search-icon" />

      <input
        type="search"
        placeholder={t("farmer.resources.bookings.searchPlaceholder")}
        aria-label={t("farmer.resources.bookings.searchAriaLabel")}
        value={bookingSearch}
        onChange={(e) => setBookingSearch(e.target.value)}
      />
    </div>

    <select
      aria-label={t("farmer.resources.bookings.filterAriaLabel")}
      value={bookingFilter}
      onChange={(e) => setBookingFilter(e.target.value)}
    >
      <option value="all">{t("farmer.resources.bookings.filters.all")}</option>
      <option value="upcoming">{t("farmer.resources.bookings.filters.upcoming")}</option>
      <option value="ongoing">{t("farmer.resources.bookings.filters.ongoing")}</option>
      <option value="completed">{t("farmer.resources.bookings.filters.completed")}</option>
      <option value="cancelled">{t("farmer.resources.bookings.filters.cancelled")}</option>
    </select>
  </div>
</div>

{myBookings.length > 0 && filteredBookings.length === 0 && (
  <p className="booking-no-results">
    {t("farmer.resources.bookings.noMatches")}
  </p>
)}


    <div className="card-grid">
      {filteredBookings.map((b) => {
        const resource = state.resources.find(
          (r) => r.id === b.resourceId
        );

        return (

<article className="booking-card" key={b.booking_id}>
  <div className="booking-header">
    <div className="booking-icon">
      {resource?.type === "Equipment" ? (
        <Tractor size={26} />
      ) : (
        <Users size={26} />
      )}
    </div>

    <div className="booking-info">
      <h3>{resource?.name || t("farmer.resources.bookings.defaultResource")}</h3>
      <p>
        <MapPin size={14} />
        {translateDistrict(resource?.district)} ·{" "}
        {translateResourceType(resource?.type)}
      </p>
    </div>

    <span className={`booking-status ${(b.status || "unknown").toLowerCase()}`}>
  {translateStatus(b.status || "UNKNOWN")}
</span>
  </div>

  <div className="booking-details">
    <div className="booking-dates">
      <div>
        <span>{t("farmer.resources.bookings.startDate")}</span>
        <strong>
          {new Date(b.start).toLocaleDateString(locale, {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "UTC",
          })}
        </strong>
      </div>

      <div>
        <span>{t("farmer.resources.bookings.endDate")}</span>
        <strong>
          {new Date(b.end).toLocaleDateString(locale, {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "UTC",
          })}
        </strong>
      </div>
    </div>

    <div className="booking-duration">
      <span>{t("farmer.resources.bookings.rentalDuration")}</span>
      <strong>
        {t("common.daysCount", {
          count: 1 + (Date.parse(b.end) - Date.parse(b.start)) / 86400000,
        })}
      </strong>
    </div>
  </div>

 <div className="booking-footer">
  <div>
    <span>{t("farmer.resources.bookings.totalCost")}</span>
    <h3>{money(Number(b.cost))}</h3>
  </div>

  {b.start > bookingToday &&
    ["PENDING", "CONFIRMED"].includes(b.status) && (
      <button
        type="button"
        className="cancel-booking-btn"
        onClick={() => {
  setCancelError("");
  setCancelBookingModal(b);
}}
      >
        {t("farmer.resources.bookings.cancelBooking")}
      </button>
    )}
</div>
</article>

        );
      })}
    </div>
  </div>
)}
{/* Incoming bookings section */}
{activeTab === "incoming" && (
  <div className="incoming-bookings">
    <h3>{t("farmer.resources.incoming.title")}</h3>
    <p>{t("farmer.resources.incoming.subtitle")}</p>

    {/* Incoming booking summary cards */}
<div className="booking-summary">
  <div className="booking-summary-card">
    <CalendarDays size={24} />
    <span>{t("farmer.resources.incoming.totalBookings")}</span>
    <strong>{totalIncomingBookings}</strong>
  </div>

  <div className="booking-summary-card">
    <Clock size={24} />
    <span>{t("farmer.resources.incoming.upcoming")}</span>
    <strong>{upcomingIncomingBookings}</strong>
  </div>

  <div className="booking-summary-card">
    <CircleCheck size={24} />
    <span>{t("farmer.resources.incoming.completed")}</span>
    <strong>{completedIncomingBookings}</strong>
  </div>
</div>
{/* Search and filter incoming bookings */}
<div className="booking-toolbar">
  <h3>{t("farmer.resources.incoming.receivedTitle")}</h3>

  <div className="booking-filters">
    <div className="resource-search">
      <Search size={20} className="resource-search-icon" />

      <input
        type="search"
        placeholder={t("farmer.resources.incoming.searchPlaceholder")}
        aria-label={t("farmer.resources.incoming.searchAriaLabel")}
        value={incomingSearch}
        onChange={(e) => setIncomingSearch(e.target.value)}
      />
    </div>

    <select
      aria-label={t("farmer.resources.incoming.filterAriaLabel")}
      value={incomingFilter}
      onChange={(e) => setIncomingFilter(e.target.value)}
    >
      <option value="all">{t("farmer.resources.bookings.filters.all")}</option>
      <option value="upcoming">{t("farmer.resources.bookings.filters.upcoming")}</option>
      <option value="ongoing">{t("farmer.resources.bookings.filters.ongoing")}</option>
      <option value="completed">{t("farmer.resources.bookings.filters.completed")}</option>
      <option value="cancelled">{t("farmer.resources.bookings.filters.cancelled")}</option>
    </select>
  </div>
</div>

{incomingBookings.length > 0 && filteredIncomingBookings.length === 0 && (
  <p className="booking-no-results">
    {t("farmer.resources.incoming.noMatches")}
  </p>
)}

{/* Display bookings received for owned resources */}
<div className="incoming-booking-grid">
 {filteredIncomingBookings.map((b) => {
    const resource = myResources.find(
      (r) => r.id === b.resourceId
    );

    if (!resource) return null;

    return (
      <article className="booking-card" key={b.booking_id}>
        <div className="booking-header">
          <div className="booking-icon">
            {resource.type === "Equipment" ? (
              <Tractor size={24} />
            ) : (
              <Users size={24} />
            )}
          </div>

          <div className="booking-title">
            <h4>{resource.name}</h4>
            <p>
              <MapPin size={14} />
              {translateDistrict(resource.district)} ·{" "}
              {translateResourceType(resource.type)}
            </p>
          </div>

          <Badge status={b.status}>{translateStatus(b.status)}</Badge>
        </div>

        {/* Display the farmer who made the booking */}
        <div className="incoming-farmer">
          <Users size={20} />
          <div>
            <span>{t("farmer.resources.incoming.bookedBy")}</span>
            <strong>{b.farmer_name || t("farmer.resources.incoming.unknownFarmer")}</strong>
          </div>
        </div>

        {/* Display booking dates and duration */}
        <div className="booking-details">
          <div className="booking-dates">
            <span>{t("farmer.resources.incoming.bookingPeriod")}</span>
            <strong>
              {new Date(b.start).toLocaleDateString(locale, {
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "UTC",
              })}
              {" – "}
              {new Date(b.end).toLocaleDateString(locale, {
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "UTC",
              })}
            </strong>
          </div>

          <div className="booking-duration">
            <span>{t("farmer.resources.incoming.duration")}</span>
            <strong>
              {t("common.dayCount", {
                count: 1 + (Date.parse(b.end) - Date.parse(b.start)) / 86400000,
              })}
            </strong>
          </div>
        </div>

        {/* Display the total rental amount */}
        <div className="booking-footer">
          <div>
            <span>{t("farmer.resources.incoming.totalAmount")}</span>
            <h3>{money(Number(b.cost))}</h3>
          </div>
        </div>
      </article>
    );
  })}
</div>

{/* Display an empty state when no bookings have been received */}
{incomingBookings.length === 0 && (
  <div className="incoming-empty-state">
    <CalendarDays size={42} />
    <h3>{t("farmer.resources.incoming.emptyTitle")}</h3>
    <p>{t("farmer.resources.incoming.emptySubtitle")}</p>
  </div>
)}
  </div>
)}
{activeTab === "myResources" && (
  <div className="my-listed-resources">
    <h3>{t("farmer.resources.myResources.title")}</h3>
    <p>{t("farmer.resources.myResources.subtitle")}</p>

    <div className="booking-summary">
      <div className="booking-summary-card">
        <Tractor size={24} />
        <span>{t("farmer.resources.myResources.totalResources")}</span>
        <strong>{totalResources}</strong>
      </div>


      <div className="booking-summary-card">
        <CircleCheck size={24} />
        <span>{t("farmer.resources.myResources.available")}</span>
        <strong>{availableResources}</strong>
      </div>

      <div className="booking-summary-card">
        <Clock size={24} />
        <span>{t("farmer.resources.myResources.unavailable")}</span>
        <strong>{unavailableResources}</strong>
      </div>
    </div>

    {myResources.length === 0 && (
      <p>{t("farmer.resources.myResources.empty")}</p>
    )}

    <div className="listed-resource-grid">
      {myResources.map((r) => (
        <article className="listed-resource-card" key={r.id}>
          <div className="booking-header">
            <div className="booking-icon">
              {r.type === "Equipment" ? (
                <Tractor size={24} />
              ) : (
                <Users size={24} />
              )}
            </div>

            <div>
              <h3>{r.name}</h3>
              <p>
                <MapPin size={14} />
                {translateDistrict(r.district)} ·{" "}
                {translateResourceType(r.type)}
              </p>
            </div>

            <span
              className={`booking-status ${
                r.is_available ? "confirmed" : "cancelled"
              }`}
            >
              {r.is_available
                ? t("farmer.resources.myResources.available")
                : t("farmer.resources.myResources.unavailable")}
            </span>
          </div>

          <div className="booking-footer">
            <div>
              <span>{t("farmer.resources.rentalRate")}</span>
              <h3>{money(r.rate)} / {translateUnit(r.unit)}</h3>
            </div>
          </div>
          <div className="listed-resource-actions">
  <button
  type="button"
  className="edit-resource-btn"
  onClick={() => openEditResource(r)}
>
  {t("farmer.resources.myResources.editBtn")}
</button>

  <button
  type="button"
  onClick={() => handleResourceAvailability(r)}
  className={`availability-btn ${
    r.is_available ? "unavailable" : "available"
  }`}
>
  {r.is_available
    ? t("farmer.resources.myResources.markUnavailable")
    : t("farmer.resources.myResources.markAvailable")}
</button>

{/* Open the resource deletion confirmation modal */}
<button
  type="button"
  className="delete-resource-btn"
  onClick={() => openDeleteResource(r)}
>
  {t("farmer.resources.myResources.deleteBtn")}
</button>
</div>
        </article>
      ))}
    </div>
  </div>
)}
{/* Delete resource confirmation modal */}
{deleteResourceModal && (
  <Modal
    title={t("farmer.resources.deleteModal.title")}
    onClose={() => {
      if (!isDeletingResource) {
        setDeleteResourceModal(null);
      }
    }}
  >
    <div className="stack">
      <p>{t("farmer.resources.deleteModal.confirmQuestion")}</p>

      <div className="delete-resource-info">
        <strong>{deleteResourceModal.name}</strong>

        <p>
          {translateDistrict(deleteResourceModal.district)} ·{" "}
          {translateResourceType(deleteResourceModal.type)}
        </p>

        <strong>
          {money(deleteResourceModal.rate)} /{" "}
          {translateUnit(deleteResourceModal.unit)}
        </strong>
      </div>

      <p style={{ color: "#b91c1c" }}>
        {t("farmer.resources.deleteModal.cannotUndo")}
      </p>

      {deleteResourceError && (
        <p role="alert" style={{ color: "#b91c1c" }}>
          {translateMessage(deleteResourceError)}
        </p>
      )}

      <div className="listed-resource-actions">
        <button
          type="button"
          className="edit-resource-btn"
          disabled={isDeletingResource}
          onClick={() => setDeleteResourceModal(null)}
        >
          {t("farmer.resources.deleteModal.keepBtn")}
        </button>

        <button
          type="button"
          className="delete-resource-btn"
          disabled={isDeletingResource}
          onClick={handleDeleteResource}
        >
          {isDeletingResource
            ? t("farmer.resources.deleteModal.deletingBtn")
            : t("farmer.resources.deleteModal.confirmBtn")}
        </button>
      </div>
    </div>
  </Modal>
)}
{cancelBookingModal && (
  <Modal
    title={t("farmer.resources.cancelModal.title")}
    onClose={() => {
      if (!isCancelling) setCancelBookingModal(null);
    }}
  >
    <div className="cancel-confirmation">
      <div className="cancel-warning-icon">
        <CalendarDays size={32} />
      </div>

      <h3>{t("farmer.resources.cancelModal.heading")}</h3>

      <p>{t("farmer.resources.cancelModal.description")}</p>

      <div className="cancel-booking-summary">
        <strong>
          {state.resources.find(
            (r) => r.id === cancelBookingModal.resourceId
          )?.name || t("farmer.resources.cancelModal.fallbackTitle")}
        </strong>

        <span>
          {cancelBookingModal.start} – {cancelBookingModal.end}
        </span>

        <h3>{money(Number(cancelBookingModal.cost))}</h3>
      </div>

      {cancelError && (
        <p className="cancel-error">{translateMessage(cancelError)}</p>
      )}

      <div className="cancel-modal-actions">
        <button
          type="button"
          className="keep-booking-btn"
          disabled={isCancelling}
          onClick={() => setCancelBookingModal(null)}
        >
          {t("farmer.resources.cancelModal.keepBtn")}
        </button>

        <button
          type="button"
          className="confirm-cancel-btn"
          disabled={isCancelling}
          onClick={handleCancelBooking}
        >
          {isCancelling
            ? t("farmer.resources.cancelModal.cancellingBtn")
            : t("farmer.resources.cancelModal.confirmBtn")}
        </button>
      </div>
    </div>
  </Modal>
)}
{/* Edit Resource Modal */}
{editResourceModal && (
  <Modal
    title={t("farmer.resources.editModal.title")}
    onClose={() => {
      if (!isUpdatingResource) setEditResourceModal(null);
    }}
  >
    <form
  onSubmit={handleEditResource}
  className="stack edit-resource-form"
 >
      <p className="muted">
        {t("farmer.resources.editModal.subtitle")}
      </p>

      {/* Pre-fill the existing resource details */}
      <Field label={t("farmer.resources.editModal.nameLabel")}>
        <input
          name="name"
          defaultValue={editResourceModal.name}
          required
          pattern=".*\S.*"
        />
      </Field>

      <Field label={t("farmer.resources.editModal.typeLabel")}>
        <select
          name="type"
          defaultValue={editResourceModal.type}
        >
          {["Equipment", "Labour"].map((rt) => (
            <option key={rt} value={rt}>
              {translateResourceType(rt)}
            </option>
          ))}
        </select>
      </Field>

      <Field label={t("farmer.resources.editModal.districtLabel")}>
        <select
          name="district"
          defaultValue={editResourceModal.district}
        >
          {Object.keys(positions).map((d) => (
            <option key={d} value={d}>
              {translateDistrict(d)}
            </option>
          ))}
        </select>
      </Field>

      {/* Display rental rate and rate unit side by side */}
<div className="edit-resource-rate-row">
  <Field label={t("farmer.resources.editModal.rateLabel")}>
    <input
      type="number"
      name="rate"
      defaultValue={editResourceModal.rate}
      min="1"
      max="99999999"
      step="0.01"
      required
    />
  </Field>

  <Field label={t("farmer.resources.editModal.unitLabel")}>
    <select
      name="unit"
      defaultValue={editResourceModal.unit}
    >
      {["day", "hour"].map((u) => (
        <option key={u} value={u}>
          {translateUnit(u)}
        </option>
      ))}
    </select>
  </Field>
</div>

      {/* Display validation or server errors */}
      <Notice>{editResourceError}</Notice>

      {/* Edit resource action buttons */}
      <div className="edit-resource-modal-actions">
        <button
          type="button"
          className="edit-resource-cancel-btn"
          disabled={isUpdatingResource}
          onClick={() => setEditResourceModal(null)}
        >
          {t("common.cancel")}
        </button>

        <button
          type="submit"
          className="btn"
          disabled={isUpdatingResource}
        >
          {isUpdatingResource
            ? t("farmer.resources.editModal.savingBtn")
            : t("farmer.resources.editModal.saveBtn")}
        </button>
      </div>
    </form>
  </Modal>
)}
      {modal && (
        <Modal
          title={
            modal === "new"
              ? t("farmer.resources.formModal.newTitle")
              : t("farmer.resources.formModal.bookTitle", { name: modal.name })
          }
          onClose={() => setModal(null)}
        >
          <form onSubmit={submit} className="stack">
            {modal === "new" ? (
              <>
                <Field label={t("farmer.resources.formModal.nameLabel")}>
                  <input name="name" required pattern=".*\S.*" />
                </Field>
                <Field label={t("farmer.resources.formModal.typeLabel")}>
                  <select name="type">
                    {["Equipment", "Labour"].map((rt) => (
                      <option key={rt} value={rt}>
                        {translateResourceType(rt)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t("farmer.resources.formModal.districtLabel")}>
                  <select name="district" defaultValue={state.actor?.district}>
                    {Object.keys(positions).map((d) => (
                      <option key={d} value={d}>
                        {translateDistrict(d)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t("farmer.resources.formModal.rateLabel")}>
                  <input type="number" name="rate" min="1" required />
                </Field>
                <Field label={t("farmer.resources.formModal.unitLabel")}>
                  <select name="unit">
                    {["day", "hour"].map((u) => (
                      <option key={u} value={u}>
                        {translateUnit(u)}
                      </option>
                    ))}
                  </select>
                </Field>
              </>
            ) : (
              <>
                <p>
                  {money(modal.rate)} / {translateUnit(modal.unit)}
                </p>
                <Field label={t("farmer.resources.formModal.startDateLabel")}>
                  <input
                    type="date"
                    name="start"
                    min={today}
                    required
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                  />
                </Field>
                <Field label={t("farmer.resources.formModal.endDateLabel")}>
                  <input
                    type="date"
                    name="end"
                    min={start || today}
                    required
                    value={end}
                    onChange={(e) => setEnd(e.target.value)}
                  />
                </Field>
              </>
            )}
            {modal !== "new" && modal.unit === "hour" && (
              <Field label={t("farmer.resources.formModal.hoursPerDayLabel")}>
                <input
                  type="number"
                  min="1"
                  max="24"
                  required
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                />
              </Field>
            )}
            {modal !== "new" && start && end >= start && (
              <div className="calculator">
                <small>
                  {t("farmer.resources.formModal.bookingTotalDays", {
                    count: 1 + (Date.parse(end) - Date.parse(start)) / 86400000,
                  })}
                </small>
                <strong>
                  {money(
                    (1 + (Date.parse(end) - Date.parse(start)) / 86400000) *
                      modal.rate *
                      (modal.unit === "hour" ? hours : 1),
                  )}
                </strong>
              </div>
            )}
            <Notice>{error}</Notice>
            <button className="btn">
              {modal === "new"
                ? t("farmer.resources.formModal.publishBtn")
                : t("farmer.resources.formModal.confirmBookingBtn")}
            </button>
          </form>
        </Modal>
      )}
    </section>
  );

}
export default function Farmer() {
  const [tab, setTab] = useState(tabKeys[0]),
    state = usePlatform(),
    [msg, run] = useAction();
  const { t } = useLanguage();
  return (
    <>
      <Heading
  title={t("portals.farmer")}
  subtitle={t("farmer.subtitle")}
  className="farmer-hero"
/>
       <WorkspaceShell
         className="farmer-workspace-shell"
         header={
           <nav
             className="workspace-shell-tabs farmer-navigation"
             aria-label={t("farmer.navAriaLabel")}
           >
             {tabKeys.map((item, index) => {
               const Icon = [Wheat, Package, Tractor][index];

               return (
                 <button
                   key={item}
                   type="button"
                   className={`farmer-nav-btn ${tab === item ? "active" : ""}`}
                   aria-pressed={tab === item}
                   onClick={() => setTab(item)}
                 >
                   <Icon size={21} />
                   <span>{t(`farmer.tabs.${item}`)}</span>
                 </button>
               );
             })}
           </nav>
         }
       >
      <Notice>{msg}</Notice>
      {tab === tabKeys[0] ? (
        <Register run={run} onSaved={() => setTab(tabKeys[1])} />
      ) : tab === tabKeys[1] ? (
        <Listings {...state} run={run} />
      ) : (
        <Resources state={state} run={run} />
      )}
      </WorkspaceShell>
    </>
  );
}
