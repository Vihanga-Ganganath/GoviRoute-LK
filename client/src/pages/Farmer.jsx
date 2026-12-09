import HubMap from "../components/HubMap";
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
  Wheat, PackageCheck, Scale, Globe2,
  ArrowUpRight,
  Store,
  Layers,
 CalendarCheck
} from "lucide-react";
import {
  Heading,
  Tabs,
  Field,
  Modal,
  Badge,
  Notice,
} from "../components/Workspace";
import {
  usePlatform,
  platform,
  money,
  contributionPayouts,
} from "../services/platform";
import { crops, positions, hubs, hubCatalog, nearestHub } from "../services/geography";
const tabs = [
  "Register Harvest",
  "My Listings & Export Contributions",
  "Agri-Resource Sharing Hub",
];
const options = (list) => list.map((x) => <option key={x}>{x}</option>);
function Register({ run, onSaved }) {
  const { actor, harvests } = usePlatform();
  const homeDistrict = positions[actor?.district] ? actor.district : "Matale";
  const [channel, setChannel] = useState("Local Marketplace"),
    [district, setDistrict] = useState(homeDistrict);
  const local = channel === "Local Marketplace";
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
          coordinates: local
            ? [Number(d.latitude), Number(d.longitude)]
            : positions[d.district],
          channel,
        }),
      "Harvest submitted for QA verification.",
      onSaved,
    );
  }
  return (
    <section className={local ? "harvest-register-layout" : "harvest-register-layout hub-split"}>
  <div className="panel form-panel harvest-register-form">
      <h2>Register Harvest</h2>
      <p>Choose where to send your harvest for verification.</p>
      <Tabs
        items={["Local Marketplace", "Export Hub"]}
        value={channel}
        onChange={(v) => {
          setChannel(v);
          setDistrict(v === "Export Hub" ? nearestHub(district) : homeDistrict);
        }}
      />
      <form onSubmit={submit} className="form-grid" key={channel}>
        <Field label="Crop">
          <select name="crop">{options(local ? crops : crops.slice(4))}</select>
        </Field>
        <Field label="Harvest weight (kg)">
          <input
            required
            type="number"
            min=".01"
            max="100000"
            step=".01"
            name="kg"
          />
        </Field>
        <Field label={local ? "District" : "Export hub"}>
          <select
            name="district"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
          >
            {Object.keys(local ? positions : hubs).map((d) => (
              <option key={d} value={d}>
                {local ? d : hubs[d]}
              </option>
            ))}
          </select>
        </Field>
        {local && (
          <>
            <Field label="Price (LKR/kg)">
              <input name="price" required type="number" min=".01" step=".01" />
            </Field>
            {["Latitude", "Longitude"].map((label, i) => (
              <Field label={label} key={label + district}>
                <input
                  name={label.toLowerCase()}
                  required
                  type="number"
                  step="any"
                  min={i ? -180 : -90}
                  max={i ? 180 : 90}
                  defaultValue={positions[district][i]}
                />
              </Field>
            ))}
          </>
        )}
        {local && <div className="full form-hint">
          <MapPin size={16} />
          Nearest consolidation hub · {hubs[nearestHub(district)]}
        </div>}
        <div className="full">
          <button className="btn" disabled={!actor}>
            Submit for QA
          </button>
        </div>
           </form>
    </div>

    {/* Visual introduction to the harvest journey */}
    {local ? <aside className="harvest-journey">
      <div className="harvest-journey-content">
        <span className="harvest-journey-eyebrow">
          FROM FARM TO MARKET
        </span>

        <h2>Harvest Journey</h2>

        <p>
          Every harvest begins with dedication.
          Every journey creates opportunity.
        </p>

        <div className="harvest-journey-steps">
          <span>01 — Register</span>
          <span>02 — Verify</span>
          <span>03 — Connect</span>
        </div>
      </div>
    </aside> : <HubMap record={hubCatalog.find(h => h.town === district)} farms={harvests.filter(h => h.farmer_id === actor?.user_id)} directions />}
  </section>
  );
}
function Listings({ harvests, lots, actor, run }) {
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

  return (
    <section className="panel harvest-portfolio">

      {/* Portfolio introduction */}
      <div className="portfolio-header">
        <span className="portfolio-eyebrow">
          GOVIROUTE / HARVEST PORTFOLIO
        </span>

        <h2>Your harvest. Your progress.</h2>

        <p>
          Track your harvests from the farm to the marketplace.
        </p>
      </div>

      {/* Portfolio summary cards */}
      <div className="portfolio-summary">

        <article className="portfolio-stat portfolio-stat-green">
          <div className="portfolio-stat-icon">
            <Wheat size={24} />
          </div>
          <span>Total listings</span>
          <strong>
            {String(myHarvests.length).padStart(2, "0")}
          </strong>
        </article>

        <article className="portfolio-stat portfolio-stat-gold">
          <div className="portfolio-stat-icon">
            <PackageCheck size={24} />
          </div>
          <span>Export contributions</span>
          <strong>
            {String(exportContributions).padStart(2, "0")}
          </strong>
        </article>

        <article className="portfolio-stat portfolio-stat-blue">
          <div className="portfolio-stat-icon">
            <Scale size={24} />
          </div>
          <span>Total weight</span>
          <strong>{totalWeight.toLocaleString()} kg</strong>
        </article>

      </div>

      {/* Harvest activity heading */}
      <div className="portfolio-activity-header">
        <div>
          <h3>Harvest activity</h3>
          <p>Manage and monitor your harvest contributions.</p>
        </div>

        <span className="portfolio-count">
          {myHarvests.length} listings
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
                  <h3>{h.crop}</h3>

                  <p>
                    <Globe2 size={15} />
                    {destination}
                  </p>
                </div>

                <div className="portfolio-card-status">
                  <Badge>{{ BOOKED: "Booked by agent", AVAILABLE: "Available", PENDING_QA: "Pending QA", POOLED: "Pooled in Export Hub", SOLD: "Sold" }[h.status] || h.status}</Badge>
                  <strong>{h.kg} kg</strong>
                </div>

              </div>

              {/* Visual harvest progress indicator */}
              <div className="portfolio-journey">

                <span className="portfolio-section-label">
                  HARVEST JOURNEY
                </span>

                <div className="portfolio-steps">
                  {["Registered", "Processing", "Final stage"].map(
                    (label, i) => (
                      <div
                        key={label}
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
                  {h.channel === "Local Marketplace" ? "LOCAL MARKETPLACE PAYOUT" : "POOL SHARE / PAYOUT"}
                </span>

                {h.channel === "Local Marketplace" ? (
                  h.allocated_payout_lkr != null ? <p><strong>{money(h.allocated_payout_lkr)}</strong> · Payout allocated</p>
                    : h.status === "AVAILABLE" && !h.price ? (
                      <form onSubmit={e => {
                        e.preventDefault();
                        const price = new FormData(e.currentTarget).get("price");
                        run(() => platform.priceListing(h.id, price), "Listing price saved.");
                      }}>
                        <Field label="Price per kg (LKR)"><input name="price" type="number" min="0.01" max="99999999.99" step="0.01" required /></Field>
                        <button className="btn">Set price for booking</button>
                      </form>
                    ) : <p>Awaiting agent booking</p>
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
          <span>Pool share</span>
        </div>
      </div>

      <div className="portfolio-share-info">
        <span>Export contribution</span>
        <h4>{l.crop} lot</h4>

        <div className="portfolio-payout-status">
          <Clock size={15} />
          {l.sale
            ? money(part.amount)
            : "Awaiting sale"}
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
          <h3>No harvest listings yet</h3>
          <p>Your registered harvests will appear here.</p>
        </div>
      )}

    </section>
  );
}

function Resources({ state, run }) {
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
        modal === "new" ? "Resource listed." : "Resource booking confirmed.",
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
    run(() => {}, "Resource updated successfully.");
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

    run(() => {}, "Resource deleted successfully.");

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
        ? "Resource marked as unavailable."
        : "Resource marked as available."
    );
  } catch (err) {
    window.alert(err.message);
  }
}
  async function handleCancelBooking() {
  if (!cancelBookingModal || isCancelling) return;

  setCancelError("");
  setIsCancelling(true);

  try {
    await platform.cancelBooking(cancelBookingModal.booking_id);

    run(() => {}, "Booking cancelled successfully.");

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
      <h2>Agri-Resource Sharing Hub</h2>
      <p>Share resources. Grow together.</p>
    </div>
  </div>

  <button
    type="button"
    className="resource-compact-list-btn"
    onClick={() => open("new")}
  >
    <Plus size={19} />
    List a resource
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
    <span>Marketplace</span>
  </button>

  <button
    type="button"
    className={activeTab === "bookings" ? "active" : ""}
    onClick={() => setActiveTab("bookings")}
  >
    <CalendarDays size={20} />
    <span>My Bookings</span>
  </button>

  <button
    type="button"
    className={activeTab === "myResources" ? "active" : ""}
    onClick={() => setActiveTab("myResources")}
  >
    <Layers size={20} />
    <span>My Listed Resources</span>
  </button>

  <button
    type="button"
    className={activeTab === "incoming" ? "active" : ""}
    onClick={() => setActiveTab("incoming")}
  >
    <CalendarCheck size={20} />
    <span>Incoming Bookings</span>
  </button>
</div>
     {activeTab === "marketplace" && (
  <>
      <div className="filters">
  <div className="resource-search">
    <Search size={20} className="resource-search-icon" />
    <input
      type="search"
      placeholder="Search resources..."
      aria-label="Search resources"
      value={search}
      onChange={(e) => setSearch(e.target.value)}
    />
  </div>
        <select
          aria-label="Resource district"
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
        >
          {options(["All districts", ...Object.keys(positions)])}
        </select>
        <select
          aria-label="Resource type"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          {options(["All types", "Equipment", "Labour"])}
        </select>
      </div>


      {/* Display resources using marketplace cards */}
<div className="marketplace-grid">
  {resources.map((r) => {
    // Retrieve the resource owner
    const ownerName =
      state.users.find(
        (u) => u.user_id === r.owner_id
      )?.full_name || "Resource owner";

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
              ? "Available"
              : "Unavailable"}
          </span>
        </div>

        {/* Resource identity and location */}
        <div className="marketplace-card-info">
          <span className="marketplace-category">
            {r.type}
          </span>

          <h3>{r.name}</h3>

          <p className="marketplace-location">
            <MapPin size={15} />
            {r.district}
          </p>
        </div>

        {/* Resource owner information */}
        <div className="marketplace-owner">
          <div className="marketplace-owner-avatar">
            {ownerName.charAt(0).toUpperCase()}
          </div>

          <div>
            <span>Listed by</span>
            <strong>{ownerName}</strong>
          </div>
        </div>

        {/* Resource rental price */}
        <div className="marketplace-price">
          <span>Rental rate</span>

          <div>
            <strong>{money(r.rate)}</strong>
            <small> / {r.unit}</small>
          </div>
        </div>
         
         {/* Open the resource availability calendar */}
<button
  type="button"
  className="marketplace-availability-btn"
  onClick={() => openAvailability(r)}
>
  <CalendarDays size={18} />
  <span>View availability</span>
  <ArrowUpRight size={16} />
</button>

        {/* Preserve the existing booking action */}
        <button
          type="button"
          className="marketplace-book-btn"
          onClick={() => open(r)}
          disabled={!r.is_available}
        >
          <span>Book resource</span>
          <span aria-hidden="true">→</span>
        </button>

        
      </article>
    );
  })}
</div>
      {!resources.length && <p>No resources match these filters.</p>}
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
      aria-label="Resource availability"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Calendar header */}
      <div className="availability-header">
        <div>
          <span className="availability-subtitle">
            RESOURCE AVAILABILITY
          </span>

          <h2>{availabilityModal.name}</h2>

          <p>
            {money(availabilityModal.rate)} /{" "}
            {availabilityModal.unit}
          </p>
        </div>

        <button
          type="button"
          className="availability-close"
          aria-label="Close calendar"
          onClick={() => setAvailabilityModal(null)}
        >
          ×
        </button>
      </div>

      {/* Calendar month navigation */}
      <div className="availability-navigation">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => changeCalendarMonth(-1)}
        >
          ‹
        </button>

        <h3>
          {calendarMonth.toLocaleDateString("en-GB", {
            month: "long",
            year: "numeric",
          })}
        </h3>

        <button
          type="button"
          aria-label="Next month"
          onClick={() => changeCalendarMonth(1)}
        >
          ›
        </button>
      </div>

      {/* Calendar weekdays */}
      <div className="availability-calendar-grid">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
          (day) => (
            <div
              className="availability-weekday"
              key={day}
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
              title={`${formatCalendarDate(date)}: ${status}`}
            >
              {index + 1}
              {isToday && (
  <small className="availability-today-label">
    Today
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
          Available
        </span>

        <span>
          <i className="booked" />
          Booked
        </span>

        <span>
          <i className="past" />
          Past dates
        </span>

        <span>
          <i className="unavailable" />
          Unavailable
        </span>
      </div>

      {/* Calendar information */}
      <div className="availability-note">
        <CalendarDays size={18} />

        <p>
          Check available dates before booking this resource.
        </p>
      </div>

      {/* Close the calendar */}
      <button
        type="button"
        className="availability-done"
        onClick={() => setAvailabilityModal(null)}
      >
        Done
      </button>
    </div>
  </div>
)}

{activeTab === "bookings" && (
  <div className="my-bookings">
    <h3>My Resource Bookings</h3>
    <p>View and manage your resource bookings.</p>

<div className="booking-summary">
  <div className="booking-summary-card">
    <CalendarDays size={24} />
    <span>Total bookings</span>
    <strong>{totalBookings}</strong>
  </div>

  <div className="booking-summary-card">
    <Clock size={24} />
    <span>Upcoming</span>
    <strong>{upcomingBookings}</strong>
  </div>

  <div className="booking-summary-card">
    <CircleCheck size={24} />
    <span>Completed</span>
    <strong>{completedBookings}</strong>
  </div>
</div>


    {myBookings.length === 0 && (
      <p>You have no resource bookings yet.</p>
    )}
    <div className="booking-toolbar">
  <h3>Booking history</h3>

  <div className="booking-filters">
    <div className="resource-search">
      <Search size={20} className="resource-search-icon" />

      <input
        type="search"
        placeholder="Search bookings..."
        aria-label="Search bookings"
        value={bookingSearch}
        onChange={(e) => setBookingSearch(e.target.value)}
      />
    </div>

    <select
      aria-label="Filter bookings"
      value={bookingFilter}
      onChange={(e) => setBookingFilter(e.target.value)}
    >
      <option value="all">All bookings</option>
      <option value="upcoming">Upcoming</option>
      <option value="ongoing">Ongoing</option>
      <option value="completed">Completed</option>
      <option value="cancelled">Cancelled</option>
    </select>
  </div>
</div>

{myBookings.length > 0 && filteredBookings.length === 0 && (
  <p className="booking-no-results">
    No matching bookings found.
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
      <h3>{resource?.name || "Resource"}</h3>
      <p>
        <MapPin size={14} />
        {resource?.district} · {resource?.type}
      </p>
    </div>

    <span className={`booking-status ${(b.status || "unknown").toLowerCase()}`}>
  {b.status || "Unknown"}
</span>
  </div>

  <div className="booking-details">
    <div className="booking-dates">
      <div>
        <span>Start date</span>
        <strong>
          {new Date(b.start).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "UTC",
          })}
        </strong>
      </div>

      <div>
        <span>End date</span>
        <strong>
          {new Date(b.end).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "UTC",
          })}
        </strong>
      </div>
    </div>

    <div className="booking-duration">
      <span>Rental duration</span>
      <strong>
        {1 + (Date.parse(b.end) - Date.parse(b.start)) / 86400000} days
      </strong>
    </div>
  </div>

 <div className="booking-footer">
  <div>
    <span>Total booking cost</span>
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
        Cancel Booking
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
    <h3>Incoming Bookings</h3>
    <p>View bookings received for your listed resources.</p>

    {/* Incoming booking summary cards */}
<div className="booking-summary">
  <div className="booking-summary-card">
    <CalendarDays size={24} />
    <span>Total bookings</span>
    <strong>{totalIncomingBookings}</strong>
  </div>

  <div className="booking-summary-card">
    <Clock size={24} />
    <span>Upcoming</span>
    <strong>{upcomingIncomingBookings}</strong>
  </div>

  <div className="booking-summary-card">
    <CircleCheck size={24} />
    <span>Completed</span>
    <strong>{completedIncomingBookings}</strong>
  </div>
</div>
{/* Search and filter incoming bookings */}
<div className="booking-toolbar">
  <h3>Received bookings</h3>

  <div className="booking-filters">
    <div className="resource-search">
      <Search size={20} className="resource-search-icon" />

      <input
        type="search"
        placeholder="Search incoming bookings..."
        aria-label="Search incoming bookings"
        value={incomingSearch}
        onChange={(e) => setIncomingSearch(e.target.value)}
      />
    </div>

    <select
      aria-label="Filter incoming bookings"
      value={incomingFilter}
      onChange={(e) => setIncomingFilter(e.target.value)}
    >
      <option value="all">All bookings</option>
      <option value="upcoming">Upcoming</option>
      <option value="ongoing">Ongoing</option>
      <option value="completed">Completed</option>
      <option value="cancelled">Cancelled</option>
    </select>
  </div>
</div>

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
              {resource.district} · {resource.type}
            </p>
          </div>

          <Badge>{b.status}</Badge>
        </div>

        {/* Display the farmer who made the booking */}
        <div className="incoming-farmer">
          <Users size={20} />
          <div>
            <span>Booked by</span>
            <strong>{b.farmer_name || "Unknown farmer"}</strong>
          </div>
        </div>

        {/* Display booking dates and duration */}
        <div className="booking-details">
          <div className="booking-dates">
            <span>Booking period</span>
            <strong>
              {new Date(b.start).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "UTC",
              })}
              {" – "}
              {new Date(b.end).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "UTC",
              })}
            </strong>
          </div>

          <div className="booking-duration">
            <span>Duration</span>
            <strong>
              {1 + (Date.parse(b.end) - Date.parse(b.start)) / 86400000}
              {" day(s)"}
            </strong>
          </div>
        </div>

        {/* Display the total rental amount */}
        <div className="booking-footer">
          <div>
            <span>Total booking amount</span>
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
    <h3>No incoming bookings yet</h3>
    <p>
      Bookings for your listed resources will appear here.
    </p>
  </div>
)}
  </div>
)}
{activeTab === "myResources" && (
  <div className="my-listed-resources">
    <h3>My Listed Resources</h3>
    <p>View and manage your listed equipment and labour services.</p>

    <div className="booking-summary">
      <div className="booking-summary-card">
        <Tractor size={24} />
        <span>Total resources</span>
        <strong>{totalResources}</strong>
      </div>


      <div className="booking-summary-card">
        <CircleCheck size={24} />
        <span>Available</span>
        <strong>{availableResources}</strong>
      </div>

      <div className="booking-summary-card">
        <Clock size={24} />
        <span>Unavailable</span>
        <strong>{unavailableResources}</strong>
      </div>
    </div>

    {myResources.length === 0 && (
      <p>You have not listed any resources yet.</p>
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
                {r.district} · {r.type}
              </p>
            </div>

            <span
              className={`booking-status ${
                r.is_available ? "confirmed" : "cancelled"
              }`}
            >
              {r.is_available ? "Available" : "Unavailable"}
            </span>
          </div>

          <div className="booking-footer">
            <div>
              <span>Rental rate</span>
              <h3>{money(r.rate)} / {r.unit}</h3>
            </div>
          </div>
          <div className="listed-resource-actions">
  <button
  type="button"
  className="edit-resource-btn"
  onClick={() => openEditResource(r)}
>
  Edit Resource
</button>

  <button
  type="button"
  onClick={() => handleResourceAvailability(r)}
  className={`availability-btn ${
    r.is_available ? "unavailable" : "available"
  }`}
>
  {r.is_available
    ? "Mark Unavailable"
    : "Mark Available"}
</button>

{/* Open the resource deletion confirmation modal */}
<button
  type="button"
  className="delete-resource-btn"
  onClick={() => openDeleteResource(r)}
>
  Delete Resource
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
    title="Delete Resource"
    onClose={() => {
      if (!isDeletingResource) {
        setDeleteResourceModal(null);
      }
    }}
  >
    <div className="stack">
      <p>
        Are you sure you want to permanently delete this resource?
      </p>

      <div className="delete-resource-info">
        <strong>{deleteResourceModal.name}</strong>

        <p>
          {deleteResourceModal.district} · {deleteResourceModal.type}
        </p>

        <strong>
          {money(deleteResourceModal.rate)} / {deleteResourceModal.unit}
        </strong>
      </div>

      <p style={{ color: "#b91c1c" }}>
        This action cannot be undone.
      </p>

      {deleteResourceError && (
        <p role="alert" style={{ color: "#b91c1c" }}>
          {deleteResourceError}
        </p>
      )}

      <div className="listed-resource-actions">
        <button
          type="button"
          className="edit-resource-btn"
          disabled={isDeletingResource}
          onClick={() => setDeleteResourceModal(null)}
        >
          Keep Resource
        </button>

        <button
          type="button"
          className="delete-resource-btn"
          disabled={isDeletingResource}
          onClick={handleDeleteResource}
        >
          {isDeletingResource ? "Deleting..." : "Confirm Delete"}
        </button>
      </div>
    </div>
  </Modal>
)}
{cancelBookingModal && (
  <Modal
    title="Cancel Booking"
    onClose={() => {
      if (!isCancelling) setCancelBookingModal(null);
    }}
  >
    <div className="cancel-confirmation">
      <div className="cancel-warning-icon">
        <CalendarDays size={32} />
      </div>

      <h3>Are you sure?</h3>

      <p>
        Are you sure you want to cancel this booking?
        Your reserved dates will become available
        to other farmers.
      </p>

      <div className="cancel-booking-summary">
        <strong>
          {state.resources.find(
            (r) => r.id === cancelBookingModal.resourceId
          )?.name || "Resource booking"}
        </strong>

        <span>
          {cancelBookingModal.start} – {cancelBookingModal.end}
        </span>

        <h3>{money(Number(cancelBookingModal.cost))}</h3>
      </div>

      {cancelError && (
        <p className="cancel-error">{cancelError}</p>
      )}

      <div className="cancel-modal-actions">
        <button
          type="button"
          className="keep-booking-btn"
          disabled={isCancelling}
          onClick={() => setCancelBookingModal(null)}
        >
          Keep Booking
        </button>

        <button
          type="button"
          className="confirm-cancel-btn"
          disabled={isCancelling}
          onClick={handleCancelBooking}
        >
          {isCancelling ? "Cancelling..." : "Yes, Cancel"}
        </button>
      </div>
    </div>
  </Modal>
)}
{/* Edit Resource Modal */}
{editResourceModal && (
  <Modal
    title="Edit Resource"
    onClose={() => {
      if (!isUpdatingResource) setEditResourceModal(null);
    }}
  >
    <form
  onSubmit={handleEditResource}
  className="stack edit-resource-form"
 >
      <p className="muted">
        Update your resource details and rental information.
      </p>

      {/* Pre-fill the existing resource details */}
      <Field label="Resource name">
        <input
          name="name"
          defaultValue={editResourceModal.name}
          required
          pattern=".*\S.*"
        />
      </Field>

      <Field label="Resource type">
        <select
          name="type"
          defaultValue={editResourceModal.type}
        >
          {options(["Equipment", "Labour"])}
        </select>
      </Field>

      <Field label="District">
        <select
          name="district"
          defaultValue={editResourceModal.district}
        >
          {options(Object.keys(positions))}
        </select>
      </Field>

      {/* Display rental rate and rate unit side by side */}
<div className="edit-resource-rate-row">
  <Field label="Rate (LKR)">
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

  <Field label="Rate unit">
    <select
      name="unit"
      defaultValue={editResourceModal.unit}
    >
      {options(["day", "hour"])}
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
          Cancel
        </button>

        <button
          type="submit"
          className="btn"
          disabled={isUpdatingResource}
        >
          {isUpdatingResource
            ? "Saving Changes..."
            : "Save Changes"}
        </button>
      </div>
    </form>
  </Modal>
)}
      {modal && (
        <Modal
          title={modal === "new" ? "List a new resource" : "Book " + modal.name}
          onClose={() => setModal(null)}
        >
          <form onSubmit={submit} className="stack">
            {modal === "new" ? (
              <>
                <Field label="Resource name">
                  <input name="name" required pattern=".*\S.*" />
                </Field>
                <Field label="Resource type">
                  <select name="type">
                    {options(["Equipment", "Labour"])}
                  </select>
                </Field>
                <Field label="District">
                  <select name="district" defaultValue={state.actor?.district}>
                    {options(Object.keys(positions))}
                  </select>
                </Field>
                <Field label="Rate (LKR)">
                  <input type="number" name="rate" min="1" required />
                </Field>
                <Field label="Rate unit">
                  <select name="unit">{options(["day", "hour"])}</select>
                </Field>
              </>
            ) : (
              <>
                <p>
                  {money(modal.rate)} / {modal.unit}
                </p>
                <Field label="Start date">
                  <input
                    type="date"
                    name="start"
                    min={today}
                    required
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                  />
                </Field>
                <Field label="End date">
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
              <Field label="Hours per day">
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
                  Booking total ·{" "}
                  {1 + (Date.parse(end) - Date.parse(start)) / 86400000} days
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
              {modal === "new" ? "Publish resource" : "Confirm booking"}
            </button>
          </form>
        </Modal>
      )}
    </section>
  );

}
export default function Farmer() {
  const [tab, setTab] = useState(tabs[0]),
    state = usePlatform(),
    [msg, run] = useAction();
  return (
    <>
      <Heading
  title="Farmer Portal"
  subtitle="Manage your harvests, export contributions, and farm resources."
  className="farmer-hero"
/>
     {/* Farmer portal navigation */}
<nav className="farmer-navigation" aria-label="Farmer portal navigation">
  {tabs.map((item, index) => {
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
        <span>{item}</span>
      </button>
    );
  })}
</nav>
      <Notice>{msg}</Notice>
      {tab === tabs[0] ? (
        <Register run={run} onSaved={() => setTab(tabs[1])} />
      ) : tab === tabs[1] ? (
        <Listings {...state} run={run} />
      ) : (
        <Resources state={state} run={run} />
      )}
    </>
  );
}
