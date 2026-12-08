import { Sprout, ShieldCheck, Store, Ship } from "lucide-react";
export const portals = [
  {
    path: "/farmer",
    label: "Farmer",
    icon: Sprout,
    color: "green",
    description: "Register harvests & share resources",
  },
  {
    path: "/qa",
    label: "QA Officer",
    icon: ShieldCheck,
    color: "blue",
    description: "Verify quality & grade submissions",
  },
  {
    path: "/agent",
    label: "Local Agent",
    icon: Store,
    color: "amber",
    description: "Discover & book local stock",
  },
  {
    path: "/exporter",
    label: "Exporter / Foreign Buyer",
    icon: Ship,
    color: "violet",
    description: "Explore & acquire export lots",
  },
];
