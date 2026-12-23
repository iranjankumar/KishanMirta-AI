import type { Buyer, MarketOption } from "@/types/market";

export const markets: MarketOption[] = [
  { id: "m1", name: "Azadpur Mandi", location: "Delhi", price: 29, distance: 42, demand: "High", transportCost: 1500, trend: "up" },
  { id: "m2", name: "Ghaziabad Market", location: "Ghaziabad", price: 28, distance: 12, demand: "Medium", transportCost: 500, trend: "steady" },
  { id: "m3", name: "Noida Produce Hub", location: "Noida", price: 29.5, distance: 31, demand: "High", transportCost: 800, trend: "up" },
  { id: "m4", name: "Meerut Mandi", location: "Meerut", price: 27.5, distance: 58, demand: "Medium", transportCost: 1800, trend: "down" },
];

export const buyers: Buyer[] = [
  { id: "b1", name: "FreshHarvest Foods", location: "Delhi NCR", crop: "Tomato", quantity: 500, quality: "Grade A", price: 30, distance: 42, paymentTerms: "Within 2 days", verified: true, updated: "Today, 9:30 AM" },
  { id: "b2", name: "GreenBasket Procurement", location: "Ghaziabad", crop: "Tomato", quantity: 700, quality: "Grade A / B", price: 28, distance: 12, paymentTerms: "Same day", verified: true, updated: "Today, 8:45 AM" },
  { id: "b3", name: "NCR Produce Network", location: "Noida", crop: "Tomato", quantity: 450, quality: "Grade A", price: 29, distance: 31, paymentTerms: "Within 3 days", verified: false, updated: "Yesterday" },
  { id: "b4", name: "HarvestLink Traders", location: "Meerut", crop: "Potato", quantity: 1200, quality: "Grade B", price: 22, distance: 58, paymentTerms: "Within 2 days", verified: true, updated: "Today, 7:15 AM" },
  { id: "b5", name: "GrainRoute Collective", location: "Hapur", crop: "Wheat", quantity: 2000, quality: "FAQ", price: 24.5, distance: 39, paymentTerms: "Within 5 days", verified: true, updated: "Yesterday" },
];

export const priceTrend = [
  { day: "Mon", price: 25.5, demand: 58 }, { day: "Tue", price: 26.2, demand: 64 },
  { day: "Wed", price: 25.8, demand: 61 }, { day: "Thu", price: 27.1, demand: 70 },
  { day: "Fri", price: 28.4, demand: 79 }, { day: "Sat", price: 29.2, demand: 86 },
  { day: "Sun", price: 30, demand: 91 },
];

export const monthlyTrend = [
  { day: "Week 1", price: 24.2 }, { day: "Week 2", price: 25.8 },
  { day: "Week 3", price: 27.4 }, { day: "Week 4", price: 29.1 },
  { day: "Today", price: 30 },
];