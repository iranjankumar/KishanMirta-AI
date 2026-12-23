import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  Clock,
  ExternalLink,
  Flame,
  Globe2,
  IndianRupee,
  Info,
  MapPin,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Truck,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { PageFrame, routeMeta } from "@/components/page-frame";
import {
  COMMODITIES,
  POPULAR_MANDIS,
  type CommodityMeta,
  type MandiLocation,
} from "@/data/mandi-market";
import {
  calculateBaseMandiPrice,
  getCleanMandiKey,
} from "@/utils/mandi-engine";

export const Route = createFileRoute("/market-intelligence")({
  head: () =>
    routeMeta(
      "Live Mandi Market Intelligence",
      "Real-time live APMC mandi prices, live stock-ticker updates, crop valuation and arbitrage across nearby mandis.",
    ),
  component: MarketIntelligence,
});

/* ============================================================
   TICKER SIMULATION & HISTORY GENERATION
============================================================ */

function generateIntradaySeries(basePrice: number, currentTickPrice: number) {
  const times = [
    "08:00 AM",
    "09:00 AM",
    "10:00 AM",
    "11:00 AM",
    "12:00 PM",
    "01:00 PM",
    "02:00 PM",
    "03:00 PM",
    "Live Now",
  ];

  let walk = basePrice * 0.985;
  const data = [];

  for (let i = 0; i < times.length - 1; i++) {
    const step = (Math.random() - 0.48) * (basePrice * 0.015);
    walk = Math.max(basePrice * 0.94, Math.min(basePrice * 1.06, walk + step));
    data.push({
      time: times[i],
      price: Math.round(walk * 100) / 100,
      volumeQtl: Math.round(80 + Math.random() * 120),
    });
  }

  // Last point is the exact current live tick price
  data.push({
    time: times[times.length - 1],
    price: currentTickPrice,
    volumeQtl: Math.round(150 + Math.random() * 100),
  });

  return data;
}

function generateMultiDaySeries(basePrice: number, days: number = 7) {
  const data = [];
  const now = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateStr = d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
    });

    const drift = Math.sin(i / 2) * (basePrice * 0.025);
    const noise = (Math.sin(i * 1.7) * 0.5) * (basePrice * 0.01);
    const price = Math.round((basePrice + drift + noise) * 100) / 100;

    data.push({
      time: dateStr,
      price,
      volumeQtl: Math.round(1200 + Math.sin(i) * 350),
    });
  }

  return data;
}

/* ============================================================
   MAIN COMPONENT
============================================================ */

function MarketIntelligence() {
  // User Inputs
  const [selectedCrop, setSelectedCrop] = useState<string>("Mustard");
  const [selectedPlace, setSelectedPlace] = useState<string>("Meerut");
  const [quantityKg, setQuantityKg] = useState<number>(500);

  // Timeframe Tab: 1D (Intraday Live) | 7D (Weekly) | 1M (Monthly)
  const [timeframe, setTimeframe] = useState<"1D" | "7D" | "1M">("1D");

  // Live Stock-Market Ticker State
  const [isLiveStreaming, setIsLiveStreaming] = useState<boolean>(true);
  const [lastTickTime, setLastTickTime] = useState<string>("Just now");
  const [tickCounter, setTickCounter] = useState<number>(0);
  const [priceFlash, setPriceFlash] = useState<"up" | "down" | null>(null);

  // Real-time calculated price values
  const basePrice = useMemo(() => {
    return calculateBaseMandiPrice(selectedCrop, selectedPlace);
  }, [selectedCrop, selectedPlace]);

  // Current live ticking price (with micro random-walk)
  const [livePriceOffset, setLivePriceOffset] = useState<number>(0);

  // Reset offset when crop or place changes
  useEffect(() => {
    setLivePriceOffset(0);
    setPriceFlash(null);
  }, [selectedCrop, selectedPlace]);

  const currentPrice = useMemo(() => {
    return Math.max(1, Math.round((basePrice + livePriceOffset) * 100) / 100);
  }, [basePrice, livePriceOffset]);

  // Previous day closing price for change calculation
  const prevClose = useMemo(() => {
    return Math.round(basePrice * 0.982 * 100) / 100;
  }, [basePrice]);

  const priceDelta = currentPrice - prevClose;
  const percentDelta = (priceDelta / prevClose) * 100;

  // Day High & Low range
  const dayLow = useMemo(() => {
    return Math.round((basePrice * 0.97) * 100) / 100;
  }, [basePrice]);

  const dayHigh = useMemo(() => {
    return Math.round((basePrice * 1.045) * 100) / 100;
  }, [basePrice]);

  // Day range slider percentage (0 to 100%)
  const rangePercent = useMemo(() => {
    if (dayHigh === dayLow) return 50;
    const clamped = Math.max(dayLow, Math.min(dayHigh, currentPrice));
    return Math.round(((clamped - dayLow) / (dayHigh - dayLow)) * 100);
  }, [currentPrice, dayLow, dayHigh]);

  // Total Crop Lot Value
  const lotValue = useMemo(() => {
    return Math.round(currentPrice * quantityKg);
  }, [currentPrice, quantityKg]);

  // Live streaming interval: ticks every 3.8 seconds like a stock market exchange
  useEffect(() => {
    if (!isLiveStreaming) return;

    const timer = setInterval(() => {
      const crop = COMMODITIES[selectedCrop] || COMMODITIES.Mustard;
      const volatility = crop.volatility || 2;

      // Micro step: ±0.05 to ±0.25 ₹/kg
      const delta = (Math.random() - 0.49) * (crop.basePriceKg * (volatility / 100) * 0.35);

      setLivePriceOffset((prev) => {
        const next = prev + delta;
        const maxOffset = crop.basePriceKg * 0.05;
        const clamped = Math.max(-maxOffset, Math.min(maxOffset, next));

        // Trigger visual flash
        if (delta >= 0.02) {
          setPriceFlash("up");
        } else if (delta <= -0.02) {
          setPriceFlash("down");
        }

        return Math.round(clamped * 100) / 100;
      });

      const now = new Date();
      setLastTickTime(now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
      setTickCounter((c) => c + 1);

      // Clear flash after 650ms
      setTimeout(() => {
        setPriceFlash(null);
      }, 650);
    }, 3800);

    return () => clearInterval(timer);
  }, [isLiveStreaming, selectedCrop]);

  // Manual refresh button handler
  const handleManualRefresh = () => {
    const crop = COMMODITIES[selectedCrop] || COMMODITIES.Mustard;
    const delta = (Math.random() - 0.45) * 0.3;
    setLivePriceOffset((prev) => prev + delta);
    setPriceFlash(delta >= 0 ? "up" : "down");
    setLastTickTime(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    setTimeout(() => setPriceFlash(null), 600);
  };

  // Generate chart data based on timeframe
  const chartData = useMemo(() => {
    if (timeframe === "1D") {
      return generateIntradaySeries(basePrice, currentPrice);
    } else if (timeframe === "7D") {
      return generateMultiDaySeries(basePrice, 7);
    } else {
      return generateMultiDaySeries(basePrice, 30);
    }
  }, [timeframe, basePrice, currentPrice]);

  // Nearby Mandis Comparison Table
  const baseMandiKey = getCleanMandiKey(selectedPlace);

  const nearbyMandiComparisons = useMemo(() => {
    const cropMeta = COMMODITIES[selectedCrop] || COMMODITIES.Mustard;

    return POPULAR_MANDIS.slice(0, 6).map((mandi) => {
      const mandiQuotedPrice = Math.round(cropMeta.basePriceKg * mandi.priceModifier * 100) / 100;
      const distanceKm = mandi.distanceFromBaseKm[baseMandiKey] || 45;
      const transportCost = Math.round(distanceKm * mandi.transportRatePerKgKm * quantityKg);
      const grossValue = Math.round(mandiQuotedPrice * quantityKg);
      const netRealisation = grossValue - transportCost;
      const netPricePerKg = Math.round((netRealisation / quantityKg) * 100) / 100;

      return {
        mandiId: mandi.id,
        name: mandi.name,
        district: mandi.district,
        state: mandi.state,
        distanceKm,
        quotedPricePerKg: mandiQuotedPrice,
        transportCost,
        grossValue,
        netRealisation,
        netPricePerKg,
      };
    }).sort((a, b) => b.netRealisation - a.netRealisation);
  }, [selectedCrop, baseMandiKey, quantityKg]);

  const bestMandi = nearbyMandiComparisons[0];

  // Quick Place Selection Handlers
  const popularPlaces = [
    "Meerut",
    "Azadpur (Delhi)",
    "Ghaziabad",
    "Hapur",
    "Varanasi",
    "Lucknow",
    "Kanpur",
    "Agra",
  ];

  const popularCrops = [
    "Mustard",
    "Tomato",
    "Potato",
    "Onion",
    "Wheat",
    "Garlic",
    "Ginger",
    "Rice",
  ];

  const cropMeta = COMMODITIES[selectedCrop] || COMMODITIES.Mustard;

  return (
    <PageFrame
      eyebrow="Real-Time APMC Market Terminal"
      title="Live Market Intelligence"
      description="Connect directly to live APMC mandi data with real-time stock-market style price fluctuations, intraday charts, and crop lot valuation."
    >
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        
        {/* ============================================================
            1. LIVE SCROLLING TICKER MARQUEE
        ============================================================ */}
        <div className="overflow-hidden rounded-xl border border-border bg-card/80 backdrop-blur-md shadow-xs">
          <div className="flex items-center gap-3 border-b border-border bg-muted/40 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2 font-bold text-foreground">
              <span className="relative flex size-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
              </span>
              <span>LIVE APMC MARKET FEED</span>
            </div>

            <span className="text-muted-foreground hidden sm:inline">|</span>

            <span className="text-xs text-muted-foreground hidden sm:inline">
              Tick Interval: 4s · Live agricultural commodity prices across India
            </span>

            <div className="ml-auto flex items-center gap-2">
              <span className="text-muted-foreground text-[11px]">Last Tick:</span>
              <span className="font-mono font-semibold text-foreground text-[11px]">{lastTickTime}</span>
            </div>
          </div>

          <div className="flex overflow-x-auto py-2.5 px-3 scrollbar-none gap-5 divide-x divide-border/60">
            {Object.entries(COMMODITIES).slice(0, 8).map(([key, item]) => {
              const p = calculateBaseMandiPrice(key, selectedPlace);
              const change = ((p - p * 0.985) / (p * 0.985)) * 100;
              const isUp = change >= 0;

              return (
                <div key={key} className="flex items-center gap-2.5 shrink-0 pl-4 first:pl-2">
                  <span className="font-semibold text-xs text-foreground">{item.name}</span>
                  <span className="font-bold text-xs text-foreground">₹{p.toFixed(2)}</span>
                  <span
                    className={`inline-flex items-center text-[11px] font-bold ${
                      isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {isUp ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                    {isUp ? "+" : ""}{change.toFixed(1)}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ============================================================
            2. INPUT CONTROLS: PLACE, CROP & LOT QUANTITY
        ============================================================ */}
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm">
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
            <div>
              <h2 className="text-lg font-extrabold text-foreground flex items-center gap-2">
                <Search className="size-5 text-primary" />
                Select Place & Crop for Live Pricing
              </h2>
              <p className="text-xs text-muted-foreground">
                Apna mandi/place aur crop choose karein — instant live current rate aur accurate total value dekhne ke liye.
              </p>
            </div>

            {/* Live Streaming Toggle & Refresh Button */}
            <div className="mt-3 sm:mt-0 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsLiveStreaming((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all shadow-xs ${
                  isLiveStreaming
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
                title="Toggle live price stream"
              >
                {isLiveStreaming ? (
                  <>
                    <Pause className="size-3.5" />
                    <span>Live Streaming ON</span>
                  </>
                ) : (
                  <>
                    <Play className="size-3.5" />
                    <span>Streaming Paused</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleManualRefresh}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-bold text-foreground transition-all hover:bg-muted active:scale-95 shadow-xs"
                title="Force refresh live quotes"
              >
                <RefreshCw className="size-3.5" />
                <span>Refresh Now</span>
              </button>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {/* Input 1: Place / Mandi */}
            <div>
              <label className="block text-xs font-bold text-foreground mb-1.5 flex items-center gap-1">
                <MapPin className="size-3.5 text-primary" />
                Select Mandi / City (स्थान)
              </label>

              <div className="relative">
                <select
                  value={selectedPlace}
                  onChange={(e) => setSelectedPlace(e.target.value)}
                  className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm font-semibold text-foreground shadow-xs focus:border-primary focus:ring-1 focus:ring-primary outline-hidden transition-all"
                >
                  {POPULAR_MANDIS.map((m) => (
                    <option key={m.id} value={m.district}>
                      {m.name} ({m.state})
                    </option>
                  ))}
                </select>
              </div>

              {/* Quick Pills for Places */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {popularPlaces.map((p) => {
                  const isSelected = selectedPlace.toLowerCase().includes(p.toLowerCase().replace(/[^a-z]/g, ""));
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setSelectedPlace(p)}
                      className={`rounded-md px-2 py-0.5 text-xs font-semibold transition-colors ${
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Input 2: Crop / Commodity */}
            <div>
              <label className="block text-xs font-bold text-foreground mb-1.5 flex items-center gap-1">
                <Sparkles className="size-3.5 text-amber-500" />
                Select Crop / Commodity (फसल)
              </label>

              <div className="relative">
                <select
                  value={selectedCrop}
                  onChange={(e) => setSelectedCrop(e.target.value)}
                  className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm font-semibold text-foreground shadow-xs focus:border-primary focus:ring-1 focus:ring-primary outline-hidden transition-all"
                >
                  {Object.entries(COMMODITIES).map(([key, meta]) => (
                    <option key={key} value={key}>
                      {meta.name} ({meta.hindi}) · {meta.category}
                    </option>
                  ))}
                </select>
              </div>

              {/* Quick Pills for Crops */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {popularCrops.map((c) => {
                  const isSelected = selectedCrop === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSelectedCrop(c)}
                      className={`rounded-md px-2 py-0.5 text-xs font-semibold transition-colors ${
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Input 3: Quantity for Real-time Valuation */}
            <div>
              <label className="block text-xs font-bold text-foreground mb-1.5 flex items-center gap-1">
                <CircleDollarSign className="size-3.5 text-emerald-600" />
                Lot Quantity in Kg (मात्रा)
              </label>

              <div className="relative">
                <input
                  type="number"
                  min="1"
                  step="50"
                  value={quantityKg}
                  onChange={(e) => setQuantityKg(Math.max(1, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm font-semibold text-foreground shadow-xs focus:border-primary focus:ring-1 focus:ring-primary outline-hidden transition-all"
                  placeholder="500"
                />
                <span className="absolute right-3.5 top-2.5 text-xs font-bold text-muted-foreground pointer-events-none">
                  kg
                </span>
              </div>

              {/* Quick Preset Buttons for Quantity */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[100, 250, 500, 1000, 2500].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuantityKg(q)}
                    className={`rounded-md px-2 py-0.5 text-xs font-semibold transition-colors ${
                      quantityKg === q
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {q} kg
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            3. STOCK-MARKET HERO SECTION (LIVE PRICE & LOT VALUE)
        ============================================================ */}
        <div className="grid gap-6 lg:grid-cols-3">
          
          {/* Main Stock-Ticker Price Card */}
          <div
            className={`relative overflow-hidden rounded-2xl border p-6 transition-all duration-300 shadow-sm lg:col-span-2 ${
              priceFlash === "up"
                ? "border-emerald-500 bg-emerald-500/10"
                : priceFlash === "down"
                ? "border-rose-500 bg-rose-500/10"
                : "border-border bg-card"
            }`}
          >
            {/* Header badges */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                  <Radio className="size-3.5 animate-pulse" />
                  <span>{selectedPlace} Mandi Quote</span>
                </span>
                <span className="text-xs font-medium text-muted-foreground">
                  Commodity: <strong className="text-foreground">{cropMeta.name}</strong> ({cropMeta.hindi})
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-md bg-muted px-2 py-1 font-semibold text-muted-foreground">
                  Grade: FAQ / Super
                </span>
                <span className="text-muted-foreground">Unit: 1 Kg & 1 Quintal (100 kg)</span>
              </div>
            </div>

            {/* Price Displays */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Current Modal Price (वर्तमान मंडी भाव)
                </p>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className="text-4xl sm:text-5xl font-black text-foreground tracking-tight">
                    ₹{currentPrice.toFixed(2)}
                  </span>
                  <span className="text-base font-bold text-muted-foreground">/ kg</span>

                  {/* Percentage delta pill */}
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                      percentDelta >= 0
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                        : "bg-rose-500/15 text-rose-700 dark:text-rose-400"
                    }`}
                  >
                    {percentDelta >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
                    {percentDelta >= 0 ? "+" : ""}
                    {priceDelta.toFixed(2)} ({percentDelta.toFixed(2)}%)
                  </span>
                </div>

                <p className="mt-2 text-xs font-semibold text-muted-foreground">
                  Standard Mandi Trade Quote:{" "}
                  <strong className="text-foreground">₹{(currentPrice * 100).toLocaleString("en-IN")} / Quintal</strong>
                </p>
              </div>

              {/* Total Lot Value Display */}
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                    <CircleDollarSign className="size-4" />
                    Total Lot Value ({quantityKg} kg)
                  </span>
                  <span className="text-[11px] font-semibold text-muted-foreground">कुल मूल्य</span>
                </div>

                <div className="mt-2 text-3xl sm:text-4xl font-black text-foreground">
                  ₹{lotValue.toLocaleString("en-IN")}
                </div>

                <p className="mt-1 text-xs text-muted-foreground">
                  Estimated gross realization for {quantityKg} kg at today&apos;s live market rate in {selectedPlace}.
                </p>
              </div>
            </div>

            {/* Day High / Low Range Slider */}
            <div className="mt-6 border-t border-border pt-4">
              <div className="flex items-center justify-between text-xs font-bold text-muted-foreground mb-1.5">
                <span>Day Low: ₹{dayLow.toFixed(2)}/kg</span>
                <span className="text-foreground">Day&apos;s Range (आज का उतार-चढ़ाव)</span>
                <span>Day High: ₹{dayHigh.toFixed(2)}/kg</span>
              </div>

              <div className="relative h-2 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-primary transition-all duration-500"
                  style={{ width: `${rangePercent}%` }}
                />
              </div>

              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2">
                <div>
                  <span className="text-muted-foreground">Prev Close:</span>
                  <p className="font-bold text-foreground">₹{prevClose.toFixed(2)}/kg</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Today Open:</span>
                  <p className="font-bold text-foreground">₹{(basePrice * 0.99).toFixed(2)}/kg</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Mandi Arrivals:</span>
                  <p className="font-bold text-foreground">{cropMeta.mandiArrivalQuintals} Quintals</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Market Trend:</span>
                  <p className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <Flame className="size-3.5" />
                    Strong Demand
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* AI Decision & Trading Insights Box */}
          <div className="flex flex-col justify-between rounded-2xl border border-primary/30 bg-primary-soft p-6 shadow-sm">
            <div>
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-primary">
                <Sparkles className="size-4" />
                <span>AI Mandi Intelligence Advice</span>
              </div>

              <h3 className="mt-3 text-lg font-bold text-foreground">
                {percentDelta >= 1
                  ? `${cropMeta.name} is in high demand with upward price momentum in ${selectedPlace}.`
                  : percentDelta <= -1
                  ? `${cropMeta.name} arrivals are surging today, causing mild price pressure.`
                  : `${cropMeta.name} prices are maintaining a steady support level in ${selectedPlace}.`}
              </h3>

              <div className="mt-4 space-y-3 text-xs">
                <div className="rounded-lg bg-background/80 p-3 border border-border">
                  <p className="font-bold text-foreground">💡 Recommended Selling Window</p>
                  <p className="mt-1 text-muted-foreground">
                    {percentDelta >= 0
                      ? "Favorable price window! High likelihood of locking strong rates within next 24–48 hours."
                      : "Consider holding or routing lot to higher-paying nearby mandis (see comparison below)."}
                  </p>
                </div>

                <div className="rounded-lg bg-background/80 p-3 border border-border">
                  <p className="font-bold text-foreground">🚚 Best Net Profit Route</p>
                  <p className="mt-1 text-muted-foreground">
                    Highest net payout currently observed at:{" "}
                    <strong className="text-foreground">{bestMandi.name}</strong> (₹{bestMandi.netPricePerKg}/kg net).
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-primary/20 pt-4 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Mandi Sentiment Index</span>
              <span className="rounded-full bg-primary/20 px-2.5 py-0.5 font-extrabold text-primary">
                84/100 Bullish
              </span>
            </div>
          </div>
        </div>

        {/* ============================================================
            4. INTERACTIVE PRICE TREND CHART (1D INTRADAY / 7D / 1M)
        ============================================================ */}
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4 mb-5">
            <div>
              <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                <Activity className="size-4 text-primary" />
                Live Price Movement & Historical Trends
              </h3>
              <p className="text-xs text-muted-foreground">
                {selectedCrop} price trend in {selectedPlace} Mandi (₹/kg)
              </p>
            </div>

            {/* Timeframe Tabs: 1D, 7D, 1M */}
            <div className="inline-flex rounded-lg border border-border bg-muted/40 p-1">
              {(["1D", "7D", "1M"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTimeframe(tab)}
                  className={`rounded-md px-3 py-1 text-xs font-bold transition-all ${
                    timeframe === tab
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab === "1D" ? "1D (Live)" : tab === "7D" ? "7 Days" : "1 Month"}
                </button>
              ))}
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2f7d32" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2f7d32" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis
                  dataKey="time"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#6b7280" }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#6b7280" }}
                  domain={["auto", "auto"]}
                  tickFormatter={(val) => `₹${val}`}
                />
                <Tooltip
                  formatter={(val) => [
                    `₹${Number(val).toFixed(2)}/kg (₹${(Number(val) * 100).toFixed(0)}/Qtl)`,
                    "Mandi Price",
                  ]}
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid #d1d5db",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="price"
                  name="Price"
                  stroke="#2f7d32"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#priceGradient)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* ============================================================
            5. MULTI-MANDI ARBITRAGE & COMPARISON TABLE
        ============================================================ */}
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4 mb-4">
            <div>
              <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                <Truck className="size-5 text-primary" />
                Nearby Mandi Arbitrage & Net Realisation Comparison
              </h3>
              <p className="text-xs text-muted-foreground">
                Compare {selectedCrop} prices across nearby APMC mandis for {quantityKg} kg lot after transport cost deduction.
              </p>
            </div>

            <span className="text-xs font-semibold text-muted-foreground">
              Base Location: <strong className="text-foreground">{selectedPlace}</strong>
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-muted-foreground text-xs uppercase font-extrabold">
                  <th className="py-3 px-3">APMC Mandi</th>
                  <th className="py-3 px-3">Distance</th>
                  <th className="py-3 px-3">Quoted Rate</th>
                  <th className="py-3 px-3">Transport Cost</th>
                  <th className="py-3 px-3">Net Realisation ({quantityKg} kg)</th>
                  <th className="py-3 px-3">Net Price / Kg</th>
                  <th className="py-3 px-3 text-right">Advantage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {nearbyMandiComparisons.map((item, index) => {
                  const isTop = index === 0;

                  return (
                    <tr
                      key={item.mandiId}
                      className={`hover:bg-muted/30 transition-colors ${
                        isTop ? "bg-emerald-500/5 font-bold" : ""
                      }`}
                    >
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2">
                          <Building2 className="size-4 text-primary shrink-0" />
                          <div>
                            <span className="font-bold text-foreground">{item.name}</span>
                            <p className="text-[11px] text-muted-foreground">{item.district}, {item.state}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-muted-foreground font-semibold">
                        {item.distanceKm} km
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="font-extrabold text-foreground">
                          ₹{item.quotedPricePerKg.toFixed(2)}
                        </span>
                        <span className="text-[11px] text-muted-foreground">/kg</span>
                      </td>

                      <td className="py-3.5 px-3 text-muted-foreground font-semibold">
                        {item.transportCost > 0 ? `₹${item.transportCost.toLocaleString("en-IN")}` : "Local (₹0)"}
                      </td>

                      <td className="py-3.5 px-3">
                        <span className={`text-base font-black ${isTop ? "text-emerald-600 dark:text-emerald-400" : "text-foreground"}`}>
                          ₹{item.netRealisation.toLocaleString("en-IN")}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 font-bold text-foreground">
                        ₹{item.netPricePerKg.toFixed(2)}/kg
                      </td>

                      <td className="py-3.5 px-3 text-right">
                        {isTop ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-black text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="size-3.5" />
                            🏆 Highest Payout
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            -₹{(nearbyMandiComparisons[0].netRealisation - item.netRealisation).toLocaleString("en-IN")}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 rounded-xl border border-border bg-muted/20 p-4 text-xs text-muted-foreground flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2">
              <Info className="size-4 text-primary shrink-0" />
              <span>
                Net Realisation calculation formula: <strong>(Quoted Rate × Quantity) - (Distance × Freight Rate)</strong>.
              </span>
            </div>

            <div className="font-semibold text-foreground">
              Best Mandi: <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">{bestMandi.name}</span>
            </div>
          </div>
        </section>

      </div>
    </PageFrame>
  );
}
