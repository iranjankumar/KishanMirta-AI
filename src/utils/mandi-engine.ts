import {
  COMMODITIES,
  POPULAR_MANDIS,
  type CommodityMeta,
  type MandiLocation,
} from "@/data/mandi-market";

export function getCleanMandiKey(place: string): string {
  const clean = (place || "").toLowerCase().replace(/[^a-z]/g, "");
  if (clean.includes("delhi") || clean.includes("azadpur")) return "delhi";
  if (clean.includes("ghaziabad") || clean.includes("sahibabad")) return "ghaziabad";
  if (clean.includes("noida") || clean.includes("greaternoida")) return "noida";
  if (clean.includes("meerut") || clean.includes("partapur")) return "meerut";
  if (clean.includes("hapur")) return "hapur";
  if (clean.includes("muzaffarnagar")) return "muzaffarnagar";
  if (clean.includes("bulandshahr")) return "bulandshahr";
  if (clean.includes("varanasi") || clean.includes("kashi") || clean.includes("banaras")) return "varanasi";
  if (clean.includes("lucknow")) return "lucknow";
  if (clean.includes("kanpur")) return "kanpur";
  if (clean.includes("agra")) return "agra";
  return "ghaziabad";
}

export function getQualityModifier(quality: string): number {
  const clean = (quality || "").toLowerCase();
  if (clean.includes("grade b") || clean.includes("b")) return 0.92;
  if (clean.includes("faq")) return 0.88;
  return 1.0; // Grade A
}

export function getCommodityMeta(cropName: string): CommodityMeta {
  const cleanName = (cropName || "").trim().toLowerCase();
  for (const [key, meta] of Object.entries(COMMODITIES)) {
    if (
      key.toLowerCase() === cleanName ||
      meta.name.toLowerCase() === cleanName ||
      cleanName.includes(key.toLowerCase()) ||
      key.toLowerCase().includes(cleanName)
    ) {
      return meta;
    }
  }
  return COMMODITIES.Tomato;
}

export function calculateBaseMandiPrice(
  cropName: string,
  placeName: string,
  quality: string = "Grade A",
): number {
  const crop = getCommodityMeta(cropName);
  const key = getCleanMandiKey(placeName);
  const mandi = POPULAR_MANDIS.find((m) => m.id === key) || POPULAR_MANDIS[0];
  const qMod = getQualityModifier(quality);

  const price = crop.basePriceKg * mandi.priceModifier * qMod;
  return Math.round(price * 100) / 100;
}

export type MandiSellingOption = {
  id: string;
  marketName: string;
  location: string;
  distance: number;
  price: number;
  grossValue: number;
  transportCost: number;
  netRealisation: number;
  demandLevel: "High" | "Medium" | "Low";
  qualityGrade: string;
  quantity: number;
  isBestNet: boolean;
};

export type SellingAnalysisResult = {
  bestOption: MandiSellingOption;
  allOptions: MandiSellingOption[];
  cropMeta: CommodityMeta;
};

export function calculateMandiSellingOptions({
  crop,
  quantityKg,
  quality = "Grade A",
  location = "Ghaziabad",
}: {
  crop: string;
  quantityKg: number;
  quality?: string;
  location?: string;
}): SellingAnalysisResult {
  const cropMeta = getCommodityMeta(crop);
  const userBaseKey = getCleanMandiKey(location);
  const qMod = getQualityModifier(quality);

  // Pick mandis relevant to the region
  let candidateMandis = POPULAR_MANDIS;

  // If user is in North / NCR, focus on NCR & Western UP mandis
  if (
    ["ghaziabad", "delhi", "noida", "meerut", "hapur", "muzaffarnagar", "bulandshahr"].includes(
      userBaseKey,
    )
  ) {
    candidateMandis = POPULAR_MANDIS.filter((m) =>
      ["ghaziabad", "delhi", "noida", "meerut", "hapur", "muzaffarnagar"].includes(m.id),
    );
  } else if (["varanasi", "lucknow", "kanpur", "agra"].includes(userBaseKey)) {
    candidateMandis = POPULAR_MANDIS.filter((m) =>
      ["varanasi", "lucknow", "kanpur", "agra", "delhi"].includes(m.id),
    );
  }

  const options: MandiSellingOption[] = candidateMandis.map((mandi) => {
    // Exact road distance from user's location
    const distance = mandi.distanceFromBaseKm[userBaseKey] ?? 35;

    // Quoted price for this crop & quality in this mandi
    const quotedPrice =
      Math.round(cropMeta.basePriceKg * mandi.priceModifier * qMod * 100) / 100;

    const grossValue = Math.round(quotedPrice * quantityKg);

    // Realistic freight calculation based on distance and lot weight
    // Base minimum transport charge ₹300 for local mandi
    const computedFreight = Math.round(distance * mandi.transportRatePerKgKm * quantityKg);
    const transportCost = Math.max(distance <= 15 ? 300 : 500, computedFreight);

    const netRealisation = grossValue - transportCost;

    return {
      id: mandi.id,
      marketName: mandi.name,
      location: mandi.district,
      distance,
      price: quotedPrice,
      grossValue,
      transportCost,
      netRealisation,
      demandLevel: mandi.demandLevel,
      qualityGrade: quality,
      quantity: quantityKg,
      isBestNet: false,
    };
  });

  // Sort by net realisation descending (highest profit first)
  options.sort((a, b) => b.netRealisation - a.netRealisation);

  if (options.length > 0) {
    options[0].isBestNet = true;
  }

  return {
    bestOption: options[0],
    allOptions: options,
    cropMeta,
  };
}
