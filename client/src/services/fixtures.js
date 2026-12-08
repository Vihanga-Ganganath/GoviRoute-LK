export const farmer = "Kamal Perera";
export const officer = "Anushka Silva";
export const sampleCode = "GOVI-EXP-GAL-CINN-2026A1";
export const positions = {
  Matale: [7.47, 80.62],
  Galle: [6.05, 80.22],
  Kandy: [7.29, 80.64],
  Kurunegala: [7.49, 80.36],
  "Nuwara Eliya": [6.95, 80.78],
  Badulla: [6.99, 81.06],
};
export const hubs = {
  Galle: "Galle Cinnamon & Spice Hub",
  Matale: "Matale Spice Consolidation Hub",
  Kandy: "Kandy Govijana Export Hub",
  Kurunegala: "Kurunegala Agri Export Center",
};
export const crops = [
  "Tomato",
  "Carrot",
  "Green beans",
  "Cabbage",
  "Cinnamon",
  "Black Pepper",
  "Cloves",
  "Nutmeg",
];
const harvest = (
  id,
  crop,
  kg,
  price,
  district,
  status,
  channel = "Local Marketplace",
  owner = farmer,
) => ({
  id,
  crop,
  kg,
  price,
  district,
  status,
  channel,
  farmer: owner,
  coordinates: positions[district],
  grade: status === "PENDING_QA" ? null : "A",
});
export const initial = {
  harvests: [
    harvest("H-101", "Tomato", 180, 180, "Matale", "AVAILABLE"),
    harvest(
      "H-102",
      "Carrot",
      240,
      220,
      "Nuwara Eliya",
      "AVAILABLE",
      "Local Marketplace",
      "Suresh Kumar",
    ),
    harvest(
      "H-103",
      "Green beans",
      120,
      320,
      "Badulla",
      "AVAILABLE",
      "Local Marketplace",
      "Nimali Jayawardena",
    ),
    harvest("H-104", "Cabbage", 250, 140, "Kandy", "BOOKED"),
    harvest("H-105", "Cinnamon", 400, 0, "Galle", "POOLED", "Export Hub"),
    harvest(
      "H-106",
      "Black Pepper",
      180,
      0,
      "Matale",
      "PENDING_QA",
      "Export Hub",
    ),
    harvest("H-107", "Tomato", 95, 160, "Kandy", "PENDING_QA"),
  ],
  lots: [
    {
      id: "GAL-001",
      crop: "Cinnamon",
      district: "Galle",
      status: "READY_FOR_SALE",
      code: sampleCode,
      contributions: [
        { harvestId: "H-105", farmer, kg: 400 },
        { farmer: "Rohan Wijesinghe", kg: 350 },
        { farmer: "Nimali Jayawardena", kg: 250 },
      ],
    },
    {
      id: "MTL-002",
      crop: "Black Pepper",
      district: "Matale",
      status: "COLLECTING",
      contributions: [{ farmer: "Suresh Kumar", kg: 640 }],
    },
  ],
  resources: [
    {
      id: "R1",
      name: "Four-wheel tractor",
      type: "Equipment",
      district: "Matale",
      rate: 6500,
      unit: "day",
    },
    {
      id: "R2",
      name: "Harvesting labour crew",
      type: "Labour",
      district: "Kandy",
      rate: 8000,
      unit: "day",
    },
  ],
  bookings: [],
};
export const markets = {
  Dambulla: [
    [120, 180],
    [180, 240],
    [240, 320],
    [90, 140],
  ],
  Peliyagoda: [
    [140, 200],
    [200, 265],
    [270, 350],
    [110, 165],
  ],
};
export const news = [
  {
    title: "Preparing for the Maha harvest",
    date: "06 Dec 2026",
    EN: "Farmers can plan harvest dates and equipment needs with their district agriculture office.",
    SI: "අස්වනු නෙළන දින සහ උපකරණ අවශ්‍යතා දිස්ත්‍රික් කෘෂිකර්ම කාර්යාලය සමඟ සැලසුම් කළ හැකිය.",
    TA: "அறுவடை நாட்களையும் உபகரணத் தேவைகளையும் மாவட்ட விவசாய அலுவலகத்துடன் திட்டமிடலாம்.",
  },
  {
    title: "Quality checks for spice exports",
    date: "05 Dec 2026",
    EN: "Spice growers should check moisture levels and keep harvest records before submitting to a hub.",
    SI: "මධ්‍යස්ථානයට භාර දීමට පෙර කුළුබඩුවල තෙතමනය මැන අස්වනු වාර්තා තබා ගන්න.",
    TA: "மையத்தில் ஒப்படைக்கும் முன் மசாலாப் பயிர்களின் ஈரப்பதத்தை அளந்து அறுவடைப் பதிவுகளைப் பராமரிக்கவும்.",
  },
];
