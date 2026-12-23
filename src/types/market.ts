export type Trend = "up" | "down" | "steady";

export interface MarketOption {
  id: string;
  name: string;
  location: string;
  price: number;
  distance: number;
  demand: "High" | "Medium" | "Low";
  transportCost: number;
  trend: Trend;
}

export interface Buyer {
  id: string;
  name: string;
  location: string;
  crop: string;
  quantity: number;
  quality: string;
  price: number;
  distance: number;
  paymentTerms: string;
  verified: boolean;
  updated: string;
}

export interface SellingInput {
  crop: string;
  quantity: number;
  quality: string;
  location: string;
}