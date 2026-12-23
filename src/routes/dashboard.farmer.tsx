import {
  createFileRoute,
  Link,
  useNavigate,
} from "@tanstack/react-router";
import {
  CircleDollarSign,
  LogOut,
  MapPinned,
  Package,
  TrendingUp,
  X,
  Check,
  Ban,
  Eye,
  CalendarDays,
  Phone,
  Mail,
  User,
  CheckCircle2,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import {
  DashboardSection,
  DashboardShell,
} from "@/components/dashboard";

import {
  MetricCard,
  PriceChart,
  RecommendationCard,
} from "@/components/market-components";

import GoogleRouteMap from "@/components/google-route-map";
import { routeMeta } from "@/components/page-frame";
import { supabase } from "@/lib/supabase";

const CROPS = [
  "Tomato",
  "Potato",
  "Onion",
  "Wheat",
  "Rice",
  "Maize",
  "Cauliflower",
  "Cabbage",
  "Carrot",
  "Peas",
  "Brinjal",
  "Okra",
  "Green Chilli",
  "Capsicum",
  "Garlic",
  "Ginger",
  "Mustard",
  "Gram",
  "Arhar Dal",
  "Moong",
  "Urad",
  "Soybean",
  "Groundnut",
  "Banana",
  "Mango",
  "Apple",
  "Guava",
  "Pomegranate",
  "Bajra",
  "Barley",
];

const ORDER_STATUSES = [
  "Accepted",
  "Processing",
  "Ready for Dispatch",
  "In Transit",
  "Delivered",
  "Cancelled",
];

type MarketRow = {
  id: number;
  commodity: string;
  market_name: string;
  location: string | null;
  price_per_kg: number;
  distance_km: number | null;
  transport_cost: number;
  demand_level: string;
  quality_grade: string;
};

type PriceHistoryRow = {
  id: number;
  commodity: string;
  market_name: string;
  price_per_kg: number;
  recorded_date: string;
};

type FarmerLot = {
  id: number;
  crop: string;
  quantity_kg: number;
  quality_grade: string;
  expected_price_per_kg: number;
  market_name: string | null;
  location: string | null;
  status: string;
  harvest_date: string | null;
  available_date: string | null;
  created_at: string;
};

type FarmerOffer = {
  id: number;
  lot_id: number;
  buyer_id: string;
  offered_price_per_kg: number;
  quantity_kg: number;
  status: string;
  created_at: string;
};

type BuyerRequirement = {
  id: number;
  buyer_id: string;
  buyer_name?: string | null;
  crop: string;
  quantity_kg: number;
  quality_grade: string;
  expected_price_per_kg: number;
  buyer_location: string | null;
  notes: string | null;
  status: string;
  accepted_by: string | null;
  created_at: string;
  updated_at: string | null;
};

type FarmerOrder = {
  id: number;
  requirement_id: number;
  buyer_id: string;
  farmer_id: string;
  crop: string;
  quantity_kg: number;
  quality_grade: string;
  agreed_price_per_kg: number;
  buyer_location: string | null;
  farmer_location: string | null;
  status: string;
  created_at: string;
  updated_at: string | null;
};

export const Route = createFileRoute("/dashboard/farmer")({
  head: () =>
    routeMeta(
      "Farmer Dashboard",
      "View the KisanMitra AI farmer dashboard."
    ),
  component: FarmerDashboard,
});

function FarmerDashboard() {
  const navigate = useNavigate();

  const [markets, setMarkets] = useState<MarketRow[]>([]);
  const [priceHistory, setPriceHistory] = useState<
    PriceHistoryRow[]
  >([]);
  const [loading, setLoading] = useState(true);

  const [farmerLots, setFarmerLots] = useState<FarmerLot[]>([]);
  const [offers, setOffers] = useState<FarmerOffer[]>([]);
  const [offersLoading, setOffersLoading] = useState(true);
  const [offerActionId, setOfferActionId] =
    useState<number | null>(null);
  const [offerMessage, setOfferMessage] = useState("");

  const [showLotForm, setShowLotForm] = useState(false);
  const [lotSaving, setLotSaving] = useState(false);
  const [lotMessage, setLotMessage] = useState("");

  const [buyerRequirements, setBuyerRequirements] =
    useState<BuyerRequirement[]>([]);
  const [requirementsLoading, setRequirementsLoading] =
    useState(true);
  const [requirementActionId, setRequirementActionId] =
    useState<number | null>(null);
  const [requirementMessage, setRequirementMessage] =
    useState("");

  const [selectedRequirement, setSelectedRequirement] =
    useState<BuyerRequirement | null>(null);

  const [orders, setOrders] = useState<FarmerOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);

  const [selectedOrder, setSelectedOrder] =
    useState<FarmerOrder | null>(null);

  const [buyerContact, setBuyerContact] = useState<{
    name: string;
    mobile: string;
    email: string;
    location: string;
  } | null>(null);

  useEffect(() => {
    if (!selectedOrder || selectedOrder.status === "Pending") {
      setBuyerContact(null);
      return;
    }
    async function loadBuyerContact() {
      if (!selectedOrder) return;
      let realName = "Buyer";
      let realMobile = "";
      let realEmail = "";
      let realLocation = selectedOrder.buyer_location || "";

      // 1. Try to read buyer's registered contact info embedded in requirement
      if (selectedOrder.requirement_id) {
        try {
          const { data: req } = await supabase
            .from("buyer_requirements")
            .select("buyer_name, buyer_location, location, payment_terms, notes")
            .eq("id", selectedOrder.requirement_id)
            .maybeSingle();

          if (req) {
            if (req.buyer_name) realName = req.buyer_name;
            if (req.buyer_location || req.location) {
              realLocation = req.buyer_location || req.location;
            }

            // Parse registered contact details from payment_terms
            if (req.payment_terms) {
              try {
                const parsed = JSON.parse(req.payment_terms);
                if (parsed.buyer_mobile || parsed.mobile) {
                  realMobile = parsed.buyer_mobile || parsed.mobile;
                }
                if (parsed.buyer_email || parsed.email) {
                  realEmail = parsed.buyer_email || parsed.email;
                }
                if (parsed.buyer_name || parsed.name) {
                  realName = parsed.buyer_name || parsed.name;
                }
              } catch {
                // Not JSON
              }
            }
          }
        } catch {
          // ignore
        }
      }

      // 2. Query buyer profile
      if (selectedOrder.buyer_id) {
        try {
          const { data: profile } = await supabase
            .from("profiles")
            .select("name, mobile, email, location")
            .eq("id", selectedOrder.buyer_id)
            .maybeSingle();

          if (profile) {
            if (profile.name) realName = profile.name;
            if (profile.mobile) realMobile = profile.mobile;
            if (profile.email) realEmail = profile.email;
            if (profile.location) realLocation = profile.location;
          }
        } catch {
          // ignore
        }
      }

      setBuyerContact({
        name: realName,
        mobile: realMobile || "Not provided during registration",
        email: realEmail || "Not provided during registration",
        location: realLocation || "Not provided",
      });
    }
    void loadBuyerContact();
  }, [selectedOrder]);

  const [orderActionId, setOrderActionId] =
    useState<number | null>(null);

  const [farmerLocation, setFarmerLocation] = useState(
    "Farmer location unavailable"
  );

  const quantity = 500;

  useEffect(() => {
    async function loadDashboardData() {
      await Promise.all([
        loadMarketData(),
        loadIncomingOffers(),
        loadBuyerRequirements(),
        loadFarmerOrders(),
        loadFarmerProfile(),
      ]);

      setLoading(false);
    }

    void loadDashboardData();
  }, []);

  async function loadFarmerProfile() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    const { data, error } = await supabase
      .from("profiles")
      .select("location")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Farmer profile error:", error);
      return;
    }

    if (data?.location) {
      setFarmerLocation(data.location);
    }
  }

  async function loadMarketData() {
    const [marketResult, historyResult] =
      await Promise.all([
        supabase
          .from("market_data")
          .select(
            "id, commodity, market_name, location, price_per_kg, distance_km, transport_cost, demand_level, quality_grade"
          )
          .eq("commodity", "Tomato")
          .order("price_per_kg", {
            ascending: false,
          }),

        supabase
          .from("price_history")
          .select(
            "id, commodity, market_name, price_per_kg, recorded_date"
          )
          .eq("commodity", "Tomato")
          .order("recorded_date", {
            ascending: true,
          }),
      ]);

    if (marketResult.error) {
      console.error(
        "Market data error:",
        marketResult.error
      );
    }

    if (historyResult.error) {
      console.error(
        "Price history error:",
        historyResult.error
      );
    }

    setMarkets(marketResult.data || []);
    setPriceHistory(historyResult.data || []);
  }

  async function loadIncomingOffers() {
    setOffersLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setOffers([]);
      setFarmerLots([]);
      setOffersLoading(false);
      return;
    }

    const { data: lotData, error: lotError } =
      await supabase
        .from("lots")
        .select(
          "id, crop, quantity_kg, quality_grade, expected_price_per_kg, market_name, location, status, harvest_date, available_date, created_at"
        )
        .eq("farmer_id", user.id)
        .order("created_at", {
          ascending: false,
        });

    if (lotError) {
      console.error("Farmer lots error:", lotError);
      setOffers([]);
      setFarmerLots([]);
      setOffersLoading(false);
      return;
    }

    const ownLots = lotData || [];

    setFarmerLots(ownLots);

    if (ownLots.length === 0) {
      setOffers([]);
      setOffersLoading(false);
      return;
    }

    const lotIds = ownLots.map((lot) => lot.id);

    const { data: offerData, error: offerError } =
      await supabase
        .from("offers")
        .select(
          "id, lot_id, buyer_id, offered_price_per_kg, quantity_kg, status, created_at"
        )
        .in("lot_id", lotIds)
        .order("created_at", {
          ascending: false,
        });

    if (offerError) {
      console.error(
        "Incoming offers error:",
        offerError
      );
      setOffers([]);
      setOffersLoading(false);
      return;
    }

    setOffers(offerData || []);
    setOffersLoading(false);
  }

  async function loadBuyerRequirements() {
    setRequirementsLoading(true);

    const { data, error } = await supabase
      .from("buyer_requirements")
      .select("*")
      .eq("status", "Pending")
      .order("created_at", {
        ascending: false,
      });

    if (error) {
      console.error(
        "Buyer requirements error:",
        error
      );
      setBuyerRequirements([]);
      setRequirementsLoading(false);
      return;
    }

    const normalizedData: BuyerRequirement[] = (data || []).map((row: any) => ({
      id: row.id,
      buyer_id: row.buyer_id,
      buyer_name: row.buyer_name || "Buyer",
      crop: row.crop,
      quantity_kg: Number(row.quantity_kg ?? row.required_quantity_kg ?? 0),
      quality_grade: row.quality_grade || row.quality_requirement || "Standard",
      expected_price_per_kg: Number(row.expected_price_per_kg ?? row.offered_price_per_kg ?? 0),
      buyer_location: row.buyer_location || row.location || null,
      notes: row.notes || row.payment_terms || null,
      status: row.status,
      accepted_by: row.accepted_by || null,
      created_at: row.created_at,
      updated_at: row.updated_at || null,
    }));

    setBuyerRequirements(normalizedData);
    setRequirementsLoading(false);
  }

  async function loadFarmerOrders() {
    setOrdersLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setOrders([]);
      setOrdersLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("orders")
      .select(
        "id, requirement_id, buyer_id, farmer_id, crop, quantity_kg, quality_grade, agreed_price_per_kg, buyer_location, farmer_location, status, created_at, updated_at"
      )
      .eq("farmer_id", user.id)
      .order("created_at", {
        ascending: false,
      });

    if (error) {
      console.error(
        "Farmer orders error:",
        error
      );
      setOrders([]);
      setOrdersLoading(false);
      return;
    }

    setOrders(data || []);
    setOrdersLoading(false);
  }

  async function handleBuyerRequirementDecision(
    requirement: BuyerRequirement,
    status: "Accepted" | "Rejected"
  ) {
    setRequirementActionId(requirement.id);
    setRequirementMessage("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setRequirementMessage(
        "Please login again before processing this request."
      );
      setRequirementActionId(null);
      return;
    }

    if (status === "Rejected") {
      const { error } = await supabase
        .from("buyer_requirements")
        .update({
          status: "Rejected",
          updated_at: new Date().toISOString(),
        })
        .eq("id", requirement.id)
        .eq("status", "Pending");

      if (error) {
        console.error(
          "Requirement rejection error:",
          error
        );

        setRequirementMessage(
          `Request rejection failed: ${error.message}`
        );

        setRequirementActionId(null);
        return;
      }

      setBuyerRequirements((current) =>
        current.filter(
          (item) => item.id !== requirement.id
        )
      );

      setSelectedRequirement(null);

      setRequirementMessage(
        `Buyer request #${requirement.id} rejected successfully.`
      );

      setRequirementActionId(null);
      return;
    }

    const { data: myFarmerProfile } = await supabase
      .from("profiles")
      .select("name, mobile, email, location")
      .eq("id", user.id)
      .maybeSingle();

    const farmerNotesPayload = JSON.stringify({
      farmer_name: myFarmerProfile?.name || "Farmer",
      farmer_mobile: myFarmerProfile?.mobile || user.phone || "",
      farmer_email: myFarmerProfile?.email || user.email || "",
      farmer_location: farmerLocation,
      notes: requirement.notes || "",
    });

    const { error: requirementUpdateError } =
      await supabase
        .from("buyer_requirements")
        .update({
          status: "Accepted",
          accepted_by: user.id,
          notes: farmerNotesPayload,
          updated_at: new Date().toISOString(),
        })
        .eq("id", requirement.id)
        .eq("status", "Pending");

    if (requirementUpdateError) {
      console.error(
        "Requirement acceptance error:",
        requirementUpdateError
      );

      setRequirementMessage(
        `Request acceptance failed: ${requirementUpdateError.message}`
      );

      setRequirementActionId(null);
      return;
    }

    const { data: createdOrder, error: orderError } =
      await supabase
        .from("orders")
        .insert([
          {
            requirement_id: requirement.id,
            buyer_id: requirement.buyer_id,
            farmer_id: user.id,
            crop: requirement.crop,
            quantity_kg: requirement.quantity_kg,
            quality_grade: requirement.quality_grade,
            agreed_price_per_kg:
              requirement.expected_price_per_kg,
            buyer_location:
              requirement.buyer_location,
            farmer_location: farmerLocation,
            status: "Accepted",
          },
        ])
        .select(
          "id, requirement_id, buyer_id, farmer_id, crop, quantity_kg, quality_grade, agreed_price_per_kg, buyer_location, farmer_location, status, created_at, updated_at"
        )
        .single();

    if (orderError) {
      console.error(
        "Order creation error:",
        orderError
      );

      await supabase
        .from("buyer_requirements")
        .update({
          status: "Pending",
          accepted_by: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", requirement.id);

      setRequirementMessage(
        `Request was not converted into an order: ${orderError.message}`
      );

      setRequirementActionId(null);
      return;
    }

    if (createdOrder) {
      setOrders((currentOrders) => [
        createdOrder,
        ...currentOrders,
      ]);
    }

    setBuyerRequirements((current) =>
      current.filter(
        (item) => item.id !== requirement.id
      )
    );

    setSelectedRequirement(null);

    setRequirementMessage(
      `Buyer request #${requirement.id} accepted. Order #${createdOrder.id} created successfully.`
    );

    setRequirementActionId(null);

    await loadFarmerOrders();
  }

  async function handleOfferDecision(
    offerId: number,
    status: "Accepted" | "Rejected"
  ) {
    setOfferActionId(offerId);
    setOfferMessage("");

    const selectedOffer = offers.find(
      (offer) => offer.id === offerId
    );

    if (!selectedOffer) {
      setOfferMessage("Offer could not be found.");
      setOfferActionId(null);
      return;
    }

    const { error: offerUpdateError } =
      await supabase
        .from("offers")
        .update({
          status,
        })
        .eq("id", offerId);

    if (offerUpdateError) {
      console.error(
        "Offer decision error:",
        offerUpdateError
      );

      setOfferMessage(
        `Offer ${status.toLowerCase()} failed: ${offerUpdateError.message}`
      );

      setOfferActionId(null);
      return;
    }

    if (status === "Rejected") {
      setOffers((currentOffers) =>
        currentOffers.map((offer) =>
          offer.id === offerId
            ? {
                ...offer,
                status: "Rejected",
              }
            : offer
        )
      );

      setOfferMessage(
        `Offer #${offerId} rejected successfully.`
      );

      setOfferActionId(null);
      return;
    }

    const { error: lotUpdateError } =
      await supabase
        .from("lots")
        .update({
          status: "Sold",
        })
        .eq("id", selectedOffer.lot_id)
        .eq("status", "Available");

    if (lotUpdateError) {
      console.error(
        "Lot status update error:",
        lotUpdateError
      );

      await supabase
        .from("offers")
        .update({
          status: "Pending",
        })
        .eq("id", offerId);

      setOfferMessage(
        `Offer accepted, but lot could not be marked Sold: ${lotUpdateError.message}`
      );

      setOfferActionId(null);
      return;
    }

    setOffers((currentOffers) =>
      currentOffers.map((offer) =>
        offer.id === offerId
          ? {
              ...offer,
              status: "Accepted",
            }
          : offer
      )
    );

    await loadIncomingOffers();

    setOfferMessage(
      `Offer #${offerId} accepted. Lot #${selectedOffer.lot_id} is now Sold.`
    );

    setOfferActionId(null);
  }

  async function handleOrderStatusUpdate(
    order: FarmerOrder,
    nextStatus: string
  ) {
    if (
      order.status === "Delivered" ||
      order.status === "Cancelled"
    ) {
      return;
    }

    setOrderActionId(order.id);

    const { error } = await supabase
      .from("orders")
      .update({
        status: nextStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", order.id)
      .eq("farmer_id", order.farmer_id);

    if (error) {
      console.error(
        "Order status update error:",
        error
      );

      alert(
        `Order status update failed: ${error.message}`
      );

      setOrderActionId(null);
      return;
    }

    setOrders((current) =>
      current.map((item) =>
        item.id === order.id
          ? {
              ...item,
              status: nextStatus,
              updated_at: new Date().toISOString(),
            }
          : item
      )
    );

    setSelectedOrder((current) =>
      current && current.id === order.id
        ? {
            ...current,
            status: nextStatus,
          }
        : current
    );

    setOrderActionId(null);
  }

  async function handleCancelOrder(order: FarmerOrder) {
    if (
      order.status === "Delivered" ||
      order.status === "Cancelled"
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Cancel Order #${order.id}? This action will mark the order as Cancelled.`
    );

    if (!confirmed) return;

    setOrderActionId(order.id);

    const { error } = await supabase
      .from("orders")
      .update({
        status: "Cancelled",
        updated_at: new Date().toISOString(),
      })
      .eq("id", order.id)
      .eq("farmer_id", order.farmer_id);

    if (error) {
      console.error(
        "Order cancellation error:",
        error
      );

      alert(
        `Order cancellation failed: ${error.message}`
      );

      setOrderActionId(null);
      return;
    }

    setOrders((current) =>
      current.map((item) =>
        item.id === order.id
          ? {
              ...item,
              status: "Cancelled",
              updated_at: new Date().toISOString(),
            }
          : item
      )
    );

    setSelectedOrder((current) =>
      current && current.id === order.id
        ? {
            ...current,
            status: "Cancelled",
          }
        : current
    );

    setOrderActionId(null);
  }

  async function handleLogout() {
    const { error } =
      await supabase.auth.signOut();

    if (error) {
      console.error("Logout error:", error);
      alert(`Logout failed: ${error.message}`);
      return;
    }

    localStorage.removeItem("kisanmitra_user");

    navigate({
      to: "/login",
    });
  }

  async function handleCreateLot(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setLotSaving(true);
    setLotMessage("");

    const formData = new FormData(e.currentTarget);

    const crop = String(
      formData.get("crop") || "Tomato"
    );

    const quantityKg = Number(
      formData.get("quantityKg") || 0
    );

    const qualityGrade = String(
      formData.get("qualityGrade") || "Grade A"
    );

    const expectedPrice = Number(
      formData.get("expectedPrice") || 0
    );

    const harvestDate = String(
      formData.get("harvestDate") || ""
    );

    const availableDate = String(
      formData.get("availableDate") || ""
    );

    if (
      quantityKg <= 0 ||
      expectedPrice <= 0
    ) {
      setLotMessage(
        "Please enter valid quantity and expected price."
      );
      setLotSaving(false);
      return;
    }

    if (!harvestDate || !availableDate) {
      setLotMessage(
        "Please select harvest date and available date."
      );
      setLotSaving(false);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setLotMessage(
        "Please login again before creating a lot."
      );
      setLotSaving(false);
      return;
    }

    const { data, error } = await supabase
      .from("lots")
      .insert([
        {
          farmer_id: user.id,
          crop,
          quantity_kg: quantityKg,
          quality_grade: qualityGrade,
          expected_price_per_kg: expectedPrice,
          market_name:
            recommendedMarket.market_name,
          location:
            farmerLocation !==
            "Farmer location unavailable"
              ? farmerLocation
              : recommendedMarket.location,
          status: "Available",
          harvest_date: harvestDate,
          available_date: availableDate,
        },
      ])
      .select("id")
      .single();

    if (error) {
      console.error(
        "Create lot error:",
        error
      );

      setLotMessage(
        `Lot creation failed: ${error.message}`
      );

      setLotSaving(false);
      return;
    }

    setLotMessage(
      `Digital Lot created successfully! Lot ID: #${data.id}`
    );

    setLotSaving(false);

    await loadIncomingOffers();
  }

  if (loading) {
    return (
      <DashboardShell role="Farmer">
        <div className="mt-8 rounded-lg border border-border bg-card p-6">
          <p className="text-sm text-muted-foreground">
            Loading live market data...
          </p>
        </div>
      </DashboardShell>
    );
  }

  if (markets.length === 0) {
    return (
      <DashboardShell role="Farmer">
        <div className="mt-8 rounded-lg border border-border bg-card p-6">
          <p className="font-semibold">
            No market data available.
          </p>

          <p className="mt-1 text-sm text-muted-foreground">
            Please add market records in Supabase.
          </p>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-5 font-semibold hover:bg-muted"
          >
            <LogOut className="size-4" />
            Logout
          </button>
        </div>
      </DashboardShell>
    );
  }

  const bestMarket = markets[0]!;

  const recommendedMarket = markets.reduce(
    (best, market) => {
      const marketNet =
        market.price_per_kg * quantity -
        market.transport_cost;

      const bestNet =
        best.price_per_kg * quantity -
        best.transport_cost;

      return marketNet > bestNet
        ? market
        : best;
    },
    markets[0]!
  );

  const grossValue =
    recommendedMarket.price_per_kg *
    quantity;

  const estimatedNetRealisation =
    grossValue -
    recommendedMarket.transport_cost;

  const chartData = priceHistory
    .filter(
      (item) =>
        item.market_name ===
        recommendedMarket.market_name
    )
    .map((item) => ({
      day: item.recorded_date.slice(5),
      price: item.price_per_kg,
    }));

  const todayPrice = Math.max(
    ...markets.map(
      (market) => market.price_per_kg
    )
  );

  const pendingOffers = offers.filter(
    (offer) => offer.status === "Pending"
  );

  return (
    <DashboardShell role="Farmer">
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          to="/"
          hash="selling-demo"
          className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground"
        >
          Find Best Selling Option
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-5 font-semibold hover:bg-muted"
        >
          <LogOut className="size-4" />
          Logout
        </button>
      </div>

      <DashboardSection title="My Market Overview">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Today's Market Price"
            value={`₹${todayPrice.toFixed(2)}/kg`}
            note="Tomato · Supabase data"
            icon={<TrendingUp />}
          />

          <MetricCard
            label="Best Available Offer"
            value={`₹${bestMarket.price_per_kg.toFixed(
              2
            )}/kg`}
            note={bestMarket.market_name}
            icon={<Package />}
          />

          <MetricCard
            label="Expected Net Realisation"
            value={`₹${estimatedNetRealisation.toLocaleString(
              "en-IN"
            )}`}
            note={`For ${quantity} kg · after transport`}
            icon={<CircleDollarSign />}
          />

          <MetricCard
            label="My Digital Lots"
            value={String(farmerLots.length)}
            note="Lots created by you"
            icon={<MapPinned />}
          />
        </div>
      </DashboardSection>

      <DashboardSection title="My Digital Lots">
        {farmerLots.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-6">
            <p className="font-semibold">
              No digital lots created yet.
            </p>

            <p className="mt-1 text-sm text-muted-foreground">
              Create a lot to make your produce visible to buyers.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {farmerLots.map((lot) => (
              <div
                key={lot.id}
                className="rounded-lg border border-border bg-card p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase text-primary">
                      Lot #{lot.id}
                    </p>

                    <h3 className="mt-1 text-xl font-extrabold">
                      {lot.crop}
                    </h3>
                  </div>

                  <span
                    className={
                      lot.status === "Available"
                        ? "rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary-strong"
                        : "rounded-full bg-muted px-3 py-1 text-xs font-bold"
                    }
                  >
                    {lot.status}
                  </span>
                </div>

                <div className="mt-4 grid gap-2 text-sm">
                  <p>
                    <span className="font-semibold">
                      Quantity:
                    </span>{" "}
                    {Number(
                      lot.quantity_kg
                    ).toLocaleString("en-IN")}{" "}
                    kg
                  </p>

                  <p>
                    <span className="font-semibold">
                      Quality:
                    </span>{" "}
                    {lot.quality_grade}
                  </p>

                  <p>
                    <span className="font-semibold">
                      Expected:
                    </span>{" "}
                    ₹
                    {Number(
                      lot.expected_price_per_kg
                    ).toFixed(2)}
                    /kg
                  </p>

                  <p>
                    <span className="font-semibold">
                      Location:
                    </span>{" "}
                    {lot.location || "Not provided"}
                  </p>

                  <p>
                    <span className="font-semibold">
                      Harvest:
                    </span>{" "}
                    {lot.harvest_date || "Not provided"}
                  </p>

                  <p>
                    <span className="font-semibold">
                      Available:
                    </span>{" "}
                    {lot.available_date || "Not provided"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </DashboardSection>

      <DashboardSection title="Incoming Buyer Requirements">
        {requirementMessage && (
          <div className="mb-4 rounded-lg bg-primary-soft p-4 text-sm font-semibold text-primary-strong">
            {requirementMessage}
          </div>
        )}

        {requirementsLoading ? (
          <div className="rounded-lg border border-border bg-card p-6">
            <p className="text-sm text-muted-foreground">
              Loading buyer requirements...
            </p>
          </div>
        ) : buyerRequirements.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-6">
            <p className="font-semibold">
              No pending buyer requirements.
            </p>

            <p className="mt-1 text-sm text-muted-foreground">
              New buyer requests will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="p-4">Request</th>
                  <th className="p-4">Crop</th>
                  <th className="p-4">Quantity</th>
                  <th className="p-4">Quality</th>
                  <th className="p-4">Offer Price</th>
                  <th className="p-4">Buyer Location</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>

              <tbody>
                {buyerRequirements.map(
                  (requirement) => (
                    <tr
                      key={requirement.id}
                      className="border-t border-border"
                    >
                      <td className="p-4 font-bold">
                        #{requirement.id}
                      </td>

                      <td className="p-4 font-semibold">
                        {requirement.crop}
                      </td>

                      <td className="p-4">
                        {Number(
                          requirement.quantity_kg
                        ).toLocaleString("en-IN")}{" "}
                        kg
                      </td>

                      <td className="p-4">
                        {requirement.quality_grade}
                      </td>

                      <td className="p-4 font-bold text-primary">
                        ₹
                        {Number(
                          requirement.expected_price_per_kg
                        ).toFixed(2)}
                        /kg
                      </td>

                      <td className="p-4">
                        <div className="font-semibold text-foreground">
                          {requirement.buyer_name || "Buyer"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {requirement.buyer_location ||
                            "Not provided"}
                        </div>
                      </td>

                      <td className="p-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedRequirement(
                                requirement
                              )
                            }
                            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 font-semibold hover:bg-muted"
                          >
                            <Eye className="size-4" />
                            View Details
                          </button>

                          <button
                            type="button"
                            disabled={
                              requirementActionId ===
                              requirement.id
                            }
                            onClick={() =>
                              void handleBuyerRequirementDecision(
                                requirement,
                                "Accepted"
                              )
                            }
                            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-60"
                          >
                            <Check className="size-4" />
                            {requirementActionId ===
                            requirement.id
                              ? "Accepting..."
                              : "Accept"}
                          </button>

                          <button
                            type="button"
                            disabled={
                              requirementActionId ===
                              requirement.id
                            }
                            onClick={() =>
                              void handleBuyerRequirementDecision(
                                requirement,
                                "Rejected"
                              )
                            }
                            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 font-semibold hover:bg-muted disabled:opacity-60"
                          >
                            <Ban className="size-4" />
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}
      </DashboardSection>

      <DashboardSection title="My Buyer Orders">
        {ordersLoading ? (
          <div className="rounded-lg border border-border bg-card p-6">
            <p className="text-sm text-muted-foreground">
              Loading orders...
            </p>
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-6">
            <p className="font-semibold">
              No orders yet.
            </p>

            <p className="mt-1 text-sm text-muted-foreground">
              Accepted buyer requirements will become orders here.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-lg border border-border bg-card p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase text-primary">
                      Order #{order.id}
                    </p>

                    <h3 className="mt-1 text-xl font-extrabold">
                      {order.crop}
                    </h3>
                  </div>

                  <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary-strong">
                    {order.status}
                  </span>
                </div>

                <div className="mt-4 grid gap-2 text-sm">
                  <p>
                    <span className="font-semibold">
                      Quantity:
                    </span>{" "}
                    {Number(
                      order.quantity_kg
                    ).toLocaleString("en-IN")}{" "}
                    kg
                  </p>

                  <p>
                    <span className="font-semibold">
                      Quality:
                    </span>{" "}
                    {order.quality_grade}
                  </p>

                  <p>
                    <span className="font-semibold">
                      Agreed Price:
                    </span>{" "}
                    ₹
                    {Number(
                      order.agreed_price_per_kg
                    ).toFixed(2)}
                    /kg
                  </p>

                  <p>
                    <span className="font-semibold">
                      Buyer:
                    </span>{" "}
                    {order.buyer_location ||
                      "Not provided"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedOrder(order)
                  }
                  className="mt-5 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 font-semibold text-primary-foreground"
                >
                  <Eye className="size-4" />
                  View Order Details
                </button>
              </div>
            ))}
          </div>
        )}
      </DashboardSection>

      <DashboardSection title="Incoming Buyer Offers">
        {offerMessage && (
          <div className="mb-4 rounded-lg bg-primary-soft p-4 text-sm font-semibold text-primary-strong">
            {offerMessage}
          </div>
        )}

        {offersLoading ? (
          <div className="rounded-lg border border-border bg-card p-6">
            <p className="text-sm text-muted-foreground">
              Loading buyer offers...
            </p>
          </div>
        ) : offers.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-6">
            <p className="font-semibold">
              No buyer offers yet.
            </p>

            <p className="mt-1 text-sm text-muted-foreground">
              Offers will appear when buyers make an offer on your
              digital lots.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-4 grid gap-4 sm:grid-cols-3">
              <MetricCard
                label="Total Offers"
                value={String(offers.length)}
                note="Received on your lots"
                icon={<Package />}
              />

              <MetricCard
                label="Pending Offers"
                value={String(
                  pendingOffers.length
                )}
                note="Waiting for your decision"
                icon={<TrendingUp />}
              />

              <MetricCard
                label="Your Digital Lots"
                value={String(
                  farmerLots.length
                )}
                note="Created by you"
                icon={<MapPinned />}
              />
            </div>

            <div className="overflow-x-auto rounded-lg border border-border bg-card">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-muted">
                  <tr>
                    <th className="p-4">Offer</th>
                    <th className="p-4">Lot</th>
                    <th className="p-4">Buyer</th>
                    <th className="p-4">Quantity</th>
                    <th className="p-4">Offer Price</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {offers.map((offer) => {
                    const lot =
                      farmerLots.find(
                        (item) =>
                          item.id ===
                          offer.lot_id
                      );

                    return (
                      <tr
                        key={offer.id}
                        className="border-t border-border"
                      >
                        <td className="p-4 font-bold">
                          #{offer.id}
                        </td>

                        <td className="p-4">
                          <div className="font-semibold">
                            Lot #{offer.lot_id}
                          </div>

                          <div className="text-xs text-muted-foreground">
                            {lot?.crop ||
                              "Unknown crop"}
                          </div>
                        </td>

                        <td className="p-4">
                          Buyer{" "}
                          {offer.buyer_id.slice(
                            0,
                            8
                          )}
                          ...
                        </td>

                        <td className="p-4">
                          {Number(
                            offer.quantity_kg
                          ).toLocaleString("en-IN")}{" "}
                          kg
                        </td>

                        <td className="p-4 font-bold text-primary">
                          ₹
                          {Number(
                            offer.offered_price_per_kg
                          ).toFixed(2)}
                          /kg
                        </td>

                        <td className="p-4">
                          <span className="font-bold">
                            {offer.status}
                          </span>
                        </td>

                        <td className="p-4">
                          {offer.status ===
                          "Pending" ? (
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={
                                  offerActionId ===
                                  offer.id
                                }
                                onClick={() =>
                                  void handleOfferDecision(
                                    offer.id,
                                    "Accepted"
                                  )
                                }
                                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-60"
                              >
                                <Check className="size-4" />
                                {offerActionId ===
                                offer.id
                                  ? "Updating..."
                                  : "Accept"}
                              </button>

                              <button
                                type="button"
                                disabled={
                                  offerActionId ===
                                  offer.id
                                }
                                onClick={() =>
                                  void handleOfferDecision(
                                    offer.id,
                                    "Rejected"
                                  )
                                }
                                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 font-semibold hover:bg-muted disabled:opacity-60"
                              >
                                <Ban className="size-4" />
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs font-semibold text-muted-foreground">
                              Decision completed
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </DashboardSection>

      <DashboardSection title="Current Recommendation">
        <RecommendationCard
          marketName={
            recommendedMarket.market_name
          }
          location={
            recommendedMarket.location ||
            "Location unavailable"
          }
          distance={
            recommendedMarket.distance_km || 0
          }
          quantity={quantity}
          price={
            recommendedMarket.price_per_kg
          }
          grossValue={grossValue}
          transportCost={
            recommendedMarket.transport_cost
          }
          netRealisation={
            estimatedNetRealisation
          }
          demandLevel={
            recommendedMarket.demand_level
          }
          qualityGrade={
            recommendedMarket.quality_grade
          }
          onCreateLot={() => {
            setLotMessage("");
            setShowLotForm(true);
          }}
        />
      </DashboardSection>

      {showLotForm && (
        <section className="mt-8 rounded-lg border border-primary/30 bg-card p-5 shadow-lg sm:p-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase text-primary">
                Digital Marketplace
              </p>

              <h2 className="mt-1 text-2xl font-extrabold">
                Create Digital Lot
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Create a lot using your crop and selling details.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowLotForm(false);
                setLotMessage("");
              }}
              className="grid size-10 shrink-0 place-items-center rounded-lg hover:bg-muted"
              aria-label="Close"
            >
              <X className="size-5" />
            </button>
          </div>

          <form
            className="mt-6 grid gap-4"
            onSubmit={(e) =>
              void handleCreateLot(e)
            }
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2">
                <span className="text-sm font-semibold">
                  Crop
                </span>

                <select
                  name="crop"
                  defaultValue="Tomato"
                  required
                  className="min-h-11 rounded-lg border border-border bg-background px-3 outline-none focus:border-primary"
                >
                  {CROPS.map((crop) => (
                    <option
                      key={crop}
                      value={crop}
                    >
                      {crop}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-semibold">
                  Quantity (kg)
                </span>

                <input
                  name="quantityKg"
                  type="number"
                  min="1"
                  defaultValue={quantity}
                  required
                  className="min-h-11 rounded-lg border border-border bg-background px-3 outline-none focus:border-primary"
                />
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-semibold">
                  Quality Grade
                </span>

                <select
                  name="qualityGrade"
                  defaultValue="Grade A"
                  required
                  className="min-h-11 rounded-lg border border-border bg-background px-3 outline-none focus:border-primary"
                >
                  <option value="Grade A">
                    Grade A
                  </option>

                  <option value="Grade B">
                    Grade B
                  </option>

                  <option value="FAQ">
                    FAQ
                  </option>
                </select>
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-semibold">
                  Expected Price (₹/kg)
                </span>

                <input
                  name="expectedPrice"
                  type="number"
                  min="1"
                  step="0.01"
                  defaultValue={
                    recommendedMarket.price_per_kg
                  }
                  required
                  className="min-h-11 rounded-lg border border-border bg-background px-3 outline-none focus:border-primary"
                />
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-semibold">
                  Harvest Date
                </span>

                <input
                  name="harvestDate"
                  type="date"
                  required
                  className="min-h-11 rounded-lg border border-border bg-background px-3 outline-none focus:border-primary"
                />
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-semibold">
                  Available From
                </span>

                <input
                  name="availableDate"
                  type="date"
                  required
                  className="min-h-11 rounded-lg border border-border bg-background px-3 outline-none focus:border-primary"
                />
              </label>
            </div>

            <div className="rounded-lg bg-muted p-4">
              <div className="flex items-center gap-2">
                <CalendarDays className="size-4" />

                <p className="text-sm font-semibold">
                  Farmer Location
                </p>
              </div>

              <p className="mt-1 text-sm text-muted-foreground">
                {farmerLocation}
              </p>
            </div>

            <div className="rounded-lg bg-muted p-4">
              <p className="text-sm font-semibold">
                Recommended Market
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                {recommendedMarket.market_name} ·{" "}
                {recommendedMarket.location} ·{" "}
                {recommendedMarket.distance_km} km
              </p>
            </div>

            <button
              type="submit"
              disabled={lotSaving}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
            >
              {lotSaving
                ? "Creating Lot..."
                : "Create Lot"}
            </button>

            {lotMessage && (
              <div className="rounded-lg bg-primary-soft p-4 text-sm font-semibold text-primary-strong">
                {lotMessage}
              </div>
            )}
          </form>
        </section>
      )}

      <DashboardSection title="Price Trends">
        <div className="rounded-lg border border-border bg-card p-5">
          <div className="mb-4">
            <p className="font-semibold">
              {recommendedMarket.market_name}
            </p>

            <p className="text-sm text-muted-foreground">
              Historical tomato prices from Supabase
            </p>
          </div>

          {chartData.length > 0 ? (
            <PriceChart
              data={chartData}
              dataKey="price"
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              No price history available for this market.
            </p>
          )}
        </div>
      </DashboardSection>

      {selectedRequirement && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase text-primary">
                  Buyer Requirement
                </p>

                <h2 className="mt-1 text-2xl font-extrabold">
                  Request #{selectedRequirement.id}
                </h2>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedRequirement(null)
                }
                className="grid size-10 place-items-center rounded-lg hover:bg-muted"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg bg-muted p-4">
                <p className="text-xs text-muted-foreground">
                  Crop
                </p>

                <p className="mt-1 font-bold">
                  {selectedRequirement.crop}
                </p>
              </div>

              <div className="rounded-lg bg-muted p-4">
                <p className="text-xs text-muted-foreground">
                  Quantity
                </p>

                <p className="mt-1 font-bold">
                  {Number(
                    selectedRequirement.quantity_kg
                  ).toLocaleString("en-IN")}{" "}
                  kg
                </p>
              </div>

              <div className="rounded-lg bg-muted p-4">
                <p className="text-xs text-muted-foreground">
                  Quality
                </p>

                <p className="mt-1 font-bold">
                  {selectedRequirement.quality_grade}
                </p>
              </div>

              <div className="rounded-lg bg-muted p-4">
                <p className="text-xs text-muted-foreground">
                  Offered Price
                </p>

                <p className="mt-1 font-bold text-primary">
                  ₹
                  {Number(
                    selectedRequirement.expected_price_per_kg
                  ).toFixed(2)}
                  /kg
                </p>
              </div>

              <div className="rounded-lg bg-muted p-4">
                <p className="text-xs text-muted-foreground">
                  Buyer Name
                </p>

                <p className="mt-1 font-bold">
                  {selectedRequirement.buyer_name ||
                    "Buyer"}
                </p>
              </div>

              <div className="rounded-lg bg-muted p-4">
                <p className="text-xs text-muted-foreground">
                  Buyer Location
                </p>

                <p className="mt-1 font-bold">
                  {selectedRequirement.buyer_location ||
                    "Not provided"}
                </p>
              </div>

              <div className="rounded-lg bg-muted p-4 sm:col-span-2">
                <p className="text-xs text-muted-foreground">
                  Additional Requirement
                </p>

                <p className="mt-1">
                  {selectedRequirement.notes ||
                    "No additional requirement provided."}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={
                  requirementActionId ===
                  selectedRequirement.id
                }
                onClick={() =>
                  void handleBuyerRequirementDecision(
                    selectedRequirement,
                    "Accepted"
                  )
                }
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-60"
              >
                <Check className="size-4" />
                Accept Requirement
              </button>

              <button
                type="button"
                disabled={
                  requirementActionId ===
                  selectedRequirement.id
                }
                onClick={() =>
                  void handleBuyerRequirementDecision(
                    selectedRequirement,
                    "Rejected"
                  )
                }
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-border bg-card px-5 font-semibold hover:bg-muted disabled:opacity-60"
              >
                <Ban className="size-4" />
                Reject Requirement
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedOrder && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase text-primary">
                  Buyer Order
                </p>

                <h2 className="mt-1 text-2xl font-extrabold">
                  Order #{selectedOrder.id}
                </h2>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedOrder(null)
                }
                className="grid size-10 place-items-center rounded-lg hover:bg-muted"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-6 rounded-lg bg-primary-soft p-4">
              <p className="text-sm font-semibold">
                Current Order Status
              </p>

              <p className="mt-1 text-xl font-extrabold text-primary">
                {selectedOrder.status}
              </p>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg bg-muted p-4">
                <p className="text-xs text-muted-foreground">
                  Crop
                </p>

                <p className="mt-1 text-lg font-bold">
                  {selectedOrder.crop}
                </p>
              </div>

              <div className="rounded-lg bg-muted p-4">
                <p className="text-xs text-muted-foreground">
                  Quantity
                </p>

                <p className="mt-1 text-lg font-bold">
                  {Number(
                    selectedOrder.quantity_kg
                  ).toLocaleString("en-IN")}{" "}
                  kg
                </p>
              </div>

              <div className="rounded-lg bg-muted p-4">
                <p className="text-xs text-muted-foreground">
                  Quality
                </p>

                <p className="mt-1 font-bold">
                  {selectedOrder.quality_grade}
                </p>
              </div>

              <div className="rounded-lg bg-muted p-4">
                <p className="text-xs text-muted-foreground">
                  Agreed Price
                </p>

                <p className="mt-1 font-bold text-primary">
                  ₹
                  {Number(
                    selectedOrder.agreed_price_per_kg
                  ).toFixed(2)}
                  /kg
                </p>
              </div>

              <div className="rounded-lg bg-muted p-4">
                <p className="text-xs text-muted-foreground">
                  Buyer Location
                </p>

                <p className="mt-1 font-bold">
                  {selectedOrder.buyer_location ||
                    "Not provided"}
                </p>
              </div>

              <div className="rounded-lg bg-muted p-4">
                <p className="text-xs text-muted-foreground">
                  Farmer Location
                </p>

                <p className="mt-1 font-bold">
                  {selectedOrder.farmer_location ||
                    "Not provided"}
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-lg border border-primary/20 bg-primary-soft p-4">
              <p className="font-bold">
                Total Order Value
              </p>

              <p className="mt-1 text-2xl font-extrabold text-primary">
                ₹
                {(
                  Number(
                    selectedOrder.quantity_kg
                  ) *
                  Number(
                    selectedOrder.agreed_price_per_kg
                  )
                ).toLocaleString("en-IN")}
              </p>
            </div>

            {/* CONNECTED BUYER DETAILS - UNLOCKED ON ACCEPTANCE */}
            {selectedOrder.status !== "Pending" ? (
              <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-50/50 p-5 dark:bg-emerald-950/20">
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex size-7 items-center justify-center rounded-full bg-emerald-600 text-white">
                    <ShieldCheck className="size-4" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-base text-foreground">
                      Connected Buyer Details (खरीदार संपर्क विवरण)
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      Order Accepted! You can directly contact the buyer to coordinate delivery.
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 text-sm mt-3">
                  <div className="flex items-center gap-2.5 rounded-lg border border-border bg-card p-3">
                    <User className="size-4 text-primary shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Buyer Name</p>
                      <p className="font-bold text-foreground">
                        {buyerContact?.name || selectedOrder.buyer_location || "Registered Buyer"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-lg border border-border bg-card p-3">
                    <Phone className="size-4 text-emerald-600 shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Contact Number</p>
                      {buyerContact?.mobile && buyerContact.mobile !== "Not provided during registration" ? (
                        <a
                          href={`tel:${buyerContact.mobile}`}
                          className="font-bold text-primary hover:underline"
                        >
                          {buyerContact.mobile}
                        </a>
                      ) : (
                        <p className="font-semibold text-muted-foreground">
                          Not provided during registration
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-lg border border-border bg-card p-3">
                    <Mail className="size-4 text-blue-600 shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Email Address</p>
                      {buyerContact?.email && buyerContact.email !== "Not provided during registration" ? (
                        <a
                          href={`mailto:${buyerContact.email}`}
                          className="font-bold text-primary hover:underline"
                        >
                          {buyerContact.email}
                        </a>
                      ) : (
                        <p className="font-semibold text-muted-foreground">
                          Not provided during registration
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-lg border border-border bg-card p-3">
                    <MapPin className="size-4 text-red-500 shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Delivery Location</p>
                      <p className="font-bold text-foreground">
                        {selectedOrder.buyer_location || buyerContact?.location || "Not specified"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 rounded-lg border border-dashed border-border bg-muted/40 p-4 text-center text-xs text-muted-foreground">
                🔒 Buyer contact details will be unlocked once this order is accepted.
              </div>
            )}

            <div className="mt-5 rounded-xl border border-border bg-card p-4">
              <div className="mb-4">
                <p className="text-lg font-extrabold">
                  Farmer → Buyer Route
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  Live route directly inside KisanMitra AI
                </p>
              </div>

              {selectedOrder.farmer_location?.trim() &&
              selectedOrder.buyer_location?.trim() ? (
                <GoogleRouteMap
                  origin={selectedOrder.farmer_location}
                  destination={selectedOrder.buyer_location}
                  height="380px"
                />
              ) : (
                <div className="rounded-lg bg-muted p-5 text-sm text-muted-foreground">
                  Farmer aur buyer location available nahi hai,
                  isliye route map load nahi ho sakta.
                </div>
              )}
            </div>

            {selectedOrder.status !==
              "Delivered" &&
              selectedOrder.status !==
                "Cancelled" && (
                <div className="mt-5 rounded-lg border border-border p-4">
                  <p className="font-bold">
                    Update Order Status
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {ORDER_STATUSES.filter(
                      (status) =>
                        status !== "Accepted" &&
                        status !== "Cancelled"
                    ).map((status) => (
                      <button
                        key={status}
                        type="button"
                        disabled={
                          orderActionId ===
                          selectedOrder.id
                        }
                        onClick={() =>
                          void handleOrderStatusUpdate(
                            selectedOrder,
                            status
                          )
                        }
                        className="rounded-lg border border-border bg-card px-3 py-2 text-sm font-semibold hover:bg-muted disabled:opacity-60"
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              )}

            {selectedOrder.status !==
              "Delivered" &&
              selectedOrder.status !==
                "Cancelled" && (
                <button
                  type="button"
                  disabled={
                    orderActionId ===
                    selectedOrder.id
                  }
                  onClick={() =>
                    void handleCancelOrder(
                      selectedOrder
                    )
                  }
                  className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-destructive/30 bg-card px-5 font-semibold text-destructive hover:bg-muted disabled:opacity-60"
                >
                  <Ban className="size-4" />
                  {orderActionId ===
                  selectedOrder.id
                    ? "Cancelling..."
                    : "Cancel Order"}
                </button>
              )}

            {selectedOrder.status ===
              "Cancelled" && (
              <div className="mt-4 rounded-lg bg-destructive/10 p-4 text-sm font-semibold text-destructive">
                This order has been cancelled.
              </div>
            )}

            {selectedOrder.status ===
              "Delivered" && (
              <div className="mt-4 rounded-lg bg-primary-soft p-4 text-sm font-semibold text-primary-strong">
                This order has been delivered successfully.
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}