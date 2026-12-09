const { hashPassword } = require("../services/passwords");
const districts = require("../../shared/districts.json");

// Keep these identifiers independent of the smaller demo seed and existing users.
const families = [
  "user",
  "listing",
  "lot",
  "contribution",
  "resource",
  "booking",
  "rating",
  "news",
  "price",
];
function id(family, n) {
  const group = families.indexOf(family) + 1;
  if (!group || n < 1) throw Error("Invalid fixture identifier");
  return (
    "ad710000-0000-4000-8" +
    String(group).padStart(3, "0") +
    "-" +
    String(n).padStart(12, "0")
  );
}

const people = [
  ["Mala Senanayake", "FARMER", "Matale", "Ukuwela Pepper Growers", "SI"],
  ["Sivani Rajan", "FARMER", "Kandy", "Central Hills Cooperative", "TA"],
  ["Ravindu Silva", "FARMER", "Galle", "Southern Cinnamon Growers", "SI"],
  ["Ishara Fernando", "QA_OFFICER", "Matale", "Regional Quality Office", "EN"],
  ["Farhan Nazeer", "AGENT", "Kurunegala", "Wayamba Produce Market", "TA"],
  ["Dilani Rodrigo", "EXPORTER", "Colombo", "Serendib Spice Exports", "EN"],
  ["Mei Tan", "FOREIGN_BUYER", "Singapore", "Straits Spice Trading", "EN"],
];
const scores = [5, 4, 5, 4, 5];
const farmers = [1, 2, 3, 1, 2];
async function accounts() {
  return Promise.all(
    people.map(
      async (
        [full_name, role, district, organization_name, preferred_lang],
        i,
      ) => {
        const ratings = scores.filter((_, j) => farmers[j] === i + 1);
        return {
          user_id: id("user", i + 1),
          full_name,
          phone_number: "+9470000180" + (i + 1),
          email:
            full_name.split(" ")[0].toLowerCase() +
            "@fixtures.goviroute.example",
          role,
          district,
          organization_name,
          country: role === "FOREIGN_BUYER" ? "Singapore" : "Sri Lanka",
          preferred_lang,
          avg_rating: ratings.length
            ? ratings.reduce((a, b) => a + b, 0) / ratings.length
            : 5,
          created_at: "2026-11-01 08:00",
          password_hash: await hashPassword("GoviFixture2026!"),
        };
      },
    ),
  );
}

const vegetables = ["Tomato", "Carrot", "Green beans", "Cabbage", "Pumpkin"];
const marketVegetables = [
  { crop_type: "Tomato", Dambulla: [580, 630], Peliyagoda: [600, 650] },
  { crop_type: "Carrot", Dambulla: [580, 650], Peliyagoda: [600, 650] },
  { crop_type: "Green beans", Dambulla: [450, 550], Peliyagoda: [550, 650] },
  { crop_type: "Cabbage", Dambulla: [450, 500], Peliyagoda: [400, 450] },
  { crop_type: "Pumpkin", Dambulla: [90, 120], Peliyagoda: [120, 140] },
  { crop_type: "Beetroot", Dambulla: [530, 600], Peliyagoda: [450, 500] },
  {
    crop_type: "Beetroot (Nuwara Eliya)",
    Dambulla: [560, 580],
    Peliyagoda: [550, 600],
  },
  { crop_type: "Knolkhol", Dambulla: [380, 400], Peliyagoda: [300, 350] },
  { crop_type: "Radish", Dambulla: [70, 100], Peliyagoda: [80, 120] },
  { crop_type: "Leeks", Dambulla: [300, 350], Peliyagoda: [220, 250] },
  { crop_type: "Ladies Fingers", Dambulla: [60, 80], Peliyagoda: [50, 70] },
  { crop_type: "Brinjals", Dambulla: [250, 300], Peliyagoda: [200, 300] },
  { crop_type: "Capsicum", Dambulla: [800, 900], Peliyagoda: [750, 900] },
  { crop_type: "Cucumber", Dambulla: [50, 80], Peliyagoda: [60, 80] },
  { crop_type: "Bitter Gourd", Dambulla: [250, 320], Peliyagoda: [400, 500] },
  { crop_type: "Snake Gourd", Dambulla: [180, 250], Peliyagoda: [160, 200] },
  { crop_type: "Luffa", Dambulla: [280, 320], Peliyagoda: [250, 350] },
  { crop_type: "Long Beans", Dambulla: [150, 200], Peliyagoda: [200, 300] },
  { crop_type: "Ash Plantains", Dambulla: [180, 220], Peliyagoda: [180, 220] },
  { crop_type: "Green Chillies", Dambulla: [800, 900], Peliyagoda: [500, 600] },
  { crop_type: "Lime", Dambulla: [650, 750], Peliyagoda: [800, 900] },
  { crop_type: "Sweet Potato", Dambulla: [180, 220], Peliyagoda: [280, 300] },
  { crop_type: "Manioc", Dambulla: [80, 110], Peliyagoda: [130, 150] },
  { crop_type: "Eggplant", Dambulla: [400, 450], Peliyagoda: [260, 300] },
  { crop_type: "Potato (Imported)", Dambulla: [160, 170], Peliyagoda: [160, 350] },
  {
    crop_type: "Potato (Nuwaraeliya)",
    Dambulla: [380, 390],
    Peliyagoda: [440, 450],
  },
  { crop_type: "Big Onion (Imported)", Dambulla: [170, 190], Peliyagoda: [200, 240] },
];
function listings() {
  const states = [
    "SOLD",
    "SOLD",
    "SOLD",
    "SOLD",
    "SOLD",
    "BOOKED",
    "AVAILABLE",
    "AVAILABLE",
    "PENDING_QA",
  ];
  return states.map((status, i) => {
    const owner = farmers[i % 5],
      district = people[owner - 1][2],
      [lat, lng] = districts[district];
    const pending = status === "PENDING_QA",
      locked = ["BOOKED", "SOLD"].includes(status);
    return {
      listing_id: id("listing", i + 1),
      farmer_id: id("user", owner),
      qa_officer_id: pending ? null : id("user", 4),
      booked_by_agent_id: locked ? id("user", 5) : null,
      crop_type: vegetables[i % 5],
      quantity_kg: 100 + i * 12,
      unit_price_lkr: 125 + i * 10,
      allocated_payout_lkr: locked ? (100 + i * 12) * (125 + i * 10) : null,
      grade: pending ? "PENDING" : i % 2 ? "B" : "A",
      status,
      location: "SRID=4326;POINT(" + lng + " " + lat + ")",
      locked_at: locked ? "2026-12-03 10:00" : null,
      sold_at: status === "SOLD" ? "2026-12-04 09:00" : null,
      created_at: "2026-12-01 08:00",
      district,
      moisture_pct: pending ? null : 84 + i / 2,
      verified_at: pending ? null : "2026-12-02 09:00",
    };
  });
}

function exportsData() {
  const hubs = {
    Galle: "Galle Cinnamon & Spice Hub",
    Matale: "Matale Spice Consolidation Hub",
    Kandy: "Kandy Govijana Export Hub",
  };
  // Five historical sales cover all settlement fields. Open lots support both buyer paths.
  const scenarios = [
    ["Cinnamon", "Galle", "SOLD_TO_EXPORTER"],
    ["Black Pepper", "Matale", "DIRECT_FOREIGN_EXPORT"],
    ["Nutmeg", "Kandy", "SOLD_TO_EXPORTER"],
    ["Cloves", "Kandy", "DIRECT_FOREIGN_EXPORT"],
    ["Cinnamon", "Galle", "SOLD_TO_EXPORTER"],
    ["Cinnamon", "Galle", "READY_FOR_SALE"],
    ["Cloves", "Kandy", "READY_FOR_SALE"],
    ["Nutmeg", "Kandy", "COLLECTING"],
  ];
  const lots = [],
    contributions = [];
  scenarios.forEach(([crop_type, district, status], i) => {
    const collecting = status === "COLLECTING",
      sold = i < 5,
      foreign = status === "DIRECT_FOREIGN_EXPORT";
    const lot_id = id("lot", i + 1),
      hub_name = hubs[district];
    const weights = collecting ? [350, 325, 275] : [400, 350, 250];
    const total = weights.reduce((sum, kg) => sum + kg, 0);
    const sale = sold ? 1200000 + i * 60000 : 0,
      fee = sold ? 40000 + i * 2000 : 0;
    lots.push({
      lot_id,
      hub_name,
      district,
      crop_type,
      grade: "A",
      target_weight_kg: 1000,
      current_weight_kg: total,
      status,
      qr_certificate_code:
        "GOVI-TEST-" +
        district.toUpperCase() +
        "-" +
        crop_type.replace(" ", "-").toUpperCase() +
        "-" +
        (i + 1),
      buyer_id: sold ? id("user", foreign ? 7 : 6) : null,
      buyer_type: sold
        ? foreign
          ? "FOREIGN_BUYER"
          : "LICENSED_EXPORTER"
        : null,
      buyer_name: sold ? people[foreign ? 6 : 5][0] : null,
      shipping_responsibility: sold
        ? foreign
          ? "Buyer covers freight"
          : "Licensed exporter"
        : null,
      total_sale_amount_lkr: sale,
      hub_and_logistics_fee_lkr: fee,
      sold_at: sold ? "2026-12-05 11:00" : null,
      created_at: "2026-12-01 08:00",
    });
    weights.forEach((kg, j) => {
      const gross = (sale * kg) / total,
        deduction = (fee * kg) / total;
      contributions.push({
        contribution_id: id("contribution", 10 * (i + 1) + j + 1),
        lot_id,
        farmer_id: id("user", j + 1),
        qa_officer_id: id("user", 4),
        hub_name,
        crop_type,
        estimated_weight_kg: kg + 2,
        verified_weight_kg: kg,
        moisture_pct: 10.5 + j / 2,
        grade: "A",
        verification_status: "POOLED",
        harvest_notes:
          "Air-dried " +
          crop_type.toLowerCase() +
          ", batch " +
          (i + 1) +
          "-" +
          (j + 1),
        weight_share_pct: sold ? (100 * kg) / total : 0,
        gross_share_lkr: gross,
        fee_deduction_lkr: deduction,
        net_payout_lkr: gross - deduction,
        payout_status: sold ? (i % 2 ? "CALCULATED" : "PAID") : "PENDING_SALE",
        submitted_at: "2026-12-02 07:30",
        verified_at: "2026-12-03 09:00",
      });
    });
    if (collecting) {
      contributions.push({
        ...contributions.at(-1),
        contribution_id: id("contribution", 84),
        estimated_weight_kg: 50,
        verified_weight_kg: null,
        qa_officer_id: null,
        moisture_pct: null,
        grade: null,
        verification_status: "PENDING_QA",
        harvest_notes: "Final 50 kg awaiting inspection",
        submitted_at: "2026-12-04 07:30",
        verified_at: null,
      });
    }
  });
  return { lots, contributions };
}

const equipment = [
  ["Two-wheel tractor", "EQUIPMENT", 6500, "PER_DAY"],
  ["Cinnamon peeling crew", "LABOUR", 8200, "PER_DAY"],
  ["Mobile thresher", "EQUIPMENT", 950, "PER_HOUR"],
  ["Vegetable picking crew", "LABOUR", 7500, "PER_DAY"],
  ["Drip irrigation pump", "EQUIPMENT", 600, "PER_HOUR"],
];
const bulletins = [
  [
    "Pepper drying",
    "Dry pepper evenly before bagging.",
    "ඇසුරුම් කිරීමට පෙර ගම්මිරිස් ඒකාකාරව වියළන්න.",
    "பொதி செய்வதற்கு முன் மிளகைச் சீராக உலர்த்தவும்.",
  ],
  [
    "Cinnamon grading",
    "Separate cinnamon quills by grade.",
    "කුරුඳු කූරු ශ්‍රේණිය අනුව වෙන් කරන්න.",
    "இலவங்கப்பட்டைக் குச்சிகளைத் தரம் வாரியாகப் பிரிக்கவும்.",
  ],
  [
    "Market transport",
    "Use ventilated crates for tomatoes.",
    "තක්කාලි සඳහා වාතාශ්‍රය ඇති පෙට්ටි භාවිත කරන්න.",
    "தக்காளிக்குக் காற்றோட்டமான பெட்டிகளைப் பயன்படுத்தவும்.",
  ],
  [
    "Equipment sharing",
    "Confirm the collection date with the equipment owner.",
    "යන්ත්‍ර හිමියා සමඟ ලබාගැනීමේ දිනය තහවුරු කරන්න.",
    "கருவியைப் பெறும் தேதியை அதன் உரிமையாளருடன் உறுதிப்படுத்தவும்.",
  ],
  [
    "Harvest records",
    "Label each spice batch with its harvest date.",
    "කුළුබඩු තොගයට අස්වනු දිනය සඳහන් කරන්න.",
    "ஒவ்வொரு மசாலாத் தொகுதியிலும் அறுவடைத் தேதியைக் குறிக்கவும்.",
  ],
];

async function buildFixtures() {
  const { lots, contributions } = exportsData();
  const resources = equipment.map(
    ([title, resource_type, rate_lkr, rate_unit], i) => ({
      resource_id: id("resource", i + 1),
      owner_id: id("user", (i % 3) + 1),
      resource_type,
      title,
      district: people[i % 3][2],
      rate_lkr,
      rate_unit,
      is_available: true,
      created_at: "2026-11-20 08:30",
    }),
  );
  return {
    users: await accounts(),
    crop_listings: listings(),
    export_hub_lots: lots,
    export_lot_contributions: contributions,
    agri_resources: resources,
    resource_bookings: resources.map((r, i) => ({
      booking_id: id("booking", i + 1),
      resource_id: r.resource_id,
      farmer_id: id("user", ((i + 1) % 3) + 1),
      start_date: "2026-12-01",
      end_date: "2026-12-02",
      total_cost_lkr: r.rate_lkr * 2 * (r.rate_unit === "PER_HOUR" ? 4 : 1),
      booking_status: "COMPLETED",
      created_at: "2026-11-27 11:00",
    })),
    user_ratings: scores.map((stars, i) => ({
      rating_id: id("rating", i + 1),
      reviewer_id: id("user", 5),
      target_user_id: id("user", farmers[i]),
      reference_id: id("listing", i + 1),
      stars,
      comment: [
        "Well packed and collected on time.",
        "Good crop with minor size variation.",
        "Excellent sorting.",
        "Collection took a little longer.",
        "Weight matched the verified listing.",
      ][i],
      created_at: "2026-12-05 10:00",
    })),
    gov_agri_news: bulletins.map(([title, EN, SI, TA], i) => ({
      news_id: id("news", i + 1),
      title: "Test bulletin · " + title,
      source_url: "https://fixtures.goviroute.example/bulletins/" + (i + 1),
      raw_content: "Sample agricultural extension bulletin. " + EN,
      ai_summaries: { EN, SI, TA },
      published_date: "2026-12-0" + (i + 1),
      scraped_at: "2026-12-0" + (i + 1) + " 11:30",
    })),
    market_prices: marketVegetables.flatMap(({ crop_type, Dambulla, Peliyagoda }, i) =>
      ["Dambulla", "Peliyagoda"].map((economic_center, j) => {
        const [min_price_lkr, max_price_lkr] = j === 0 ? Dambulla : Peliyagoda;
        const fixtureIndex =
          i < 5 ? (j === 0 ? i + 1 : i + 6) : 11 + j * 22 + (i - 5);
        return {
          price_id: id("price", fixtureIndex),
          economic_center,
          crop_type,
          min_price_lkr,
          max_price_lkr,
          price_date: "2026-12-09",
          source_url:
            "https://www.harti.gov.lk/assets/pdf/food_price/daily/eng/2026/December/Vegetable%20Pricenew%20ex1%282026.12.09%29.pdf",
        };
      }),
    ),
  };
}
module.exports = { buildFixtures };
