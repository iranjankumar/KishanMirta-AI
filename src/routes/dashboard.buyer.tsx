import {
  createFileRoute,
  Link,
  useNavigate,
} from "@tanstack/react-router";

import {
  ArrowLeft,
  ClipboardList,
  LogOut,
  PackageSearch,
  ShoppingCart,
  X,
  Save,
  CheckCircle2,
  Clock3,
  XCircle,
  MapPinned,
  Truck,
  Ban,
  Phone,
  Mail,
  User,
  MapPin,
  ShieldCheck,
} from "lucide-react";

import { useEffect, useState } from "react";

import {
  DashboardSection,
  DashboardShell,
} from "@/components/dashboard";

import { MetricCard } from "@/components/market-components";
import { routeMeta } from "@/components/page-frame";
import { Button } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import GoogleRouteMap from "@/components/google-route-map";

type Lot = {
  id: number;
  farmer_id: string;
  crop: string;
  quantity_kg: number;
  quality_grade: string;
  expected_price_per_kg: number;
  market_name: string | null;
  location: string | null;
  status: string;
  created_at: string;
};

type BuyerRequirement = {
  id: number;
  buyer_id: string;
  buyer_name?: string;
  crop: string;
  quantity_kg: number;
  required_quantity_kg?: number;
  quality_grade: string;
  quality_requirement?: string;
  expected_price_per_kg: number | null;
  offered_price_per_kg?: number | null;
  buyer_location: string;
  location?: string;
  notes: string | null;
  payment_terms?: string | null;
  status: string;
  accepted_by: string | null;
  created_at: string;
  updated_at?: string;
};

type BuyerOrder = {
  id: number;
  requirement_id: number;
  buyer_id: string;
  farmer_id: string;
  crop: string;
  quantity_kg: number;
  quality_grade: string;
  agreed_price_per_kg: number;
  buyer_location: string;
  farmer_location: string;
  status: string;
  created_at: string;
  updated_at: string;
};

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
];

export const Route = createFileRoute(
  "/dashboard/buyer",
)({
  head: () =>
    routeMeta(
      "Buyer Dashboard",
      "Explore available farmer lots and purchases.",
    ),
  component: BuyerDashboard,
});

function BuyerDashboard() {
  const navigate = useNavigate();

  const [lots, setLots] = useState<Lot[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedLot, setSelectedLot] =
    useState<Lot | null>(null);

  const [offerPrice, setOfferPrice] =
    useState("");

  const [offerQuantity, setOfferQuantity] =
    useState("");

  const [offerSaving, setOfferSaving] =
    useState(false);

  const [offerMessage, setOfferMessage] =
    useState("");

  const [requirement, setRequirement] =
    useState<BuyerRequirement | null>(null);

  const [
    requirementLoading,
    setRequirementLoading,
  ] = useState(true);

  const [
    requirementSaving,
    setRequirementSaving,
  ] = useState(false);

  const [
    requirementMessage,
    setRequirementMessage,
  ] = useState("");

  const [buyerName, setBuyerName] =
    useState("");

  const [buyerLocation, setBuyerLocation] =
    useState("");

  const [crop, setCrop] =
    useState("Tomato");

  const [
    requiredQuantity,
    setRequiredQuantity,
  ] = useState("500");

  const [
    qualityRequirement,
    setQualityRequirement,
  ] = useState("Grade A");

  const [offeredPrice, setOfferedPrice] =
    useState("30");

  const [requirementNotes, setRequirementNotes] =
    useState("");

  const [orders, setOrders] =
    useState<BuyerOrder[]>([]);

  const [ordersLoading, setOrdersLoading] =
    useState(true);

  const [selectedOrder, setSelectedOrder] =
    useState<BuyerOrder | null>(null);

  const [farmerContact, setFarmerContact] = useState<{
    name: string;
    mobile: string;
    email: string;
    location: string;
  } | null>(null);

  useEffect(() => {
    if (!selectedOrder || selectedOrder.status === "Pending") {
      setFarmerContact(null);
      return;
    }
    async function loadFarmerContact() {
      if (!selectedOrder) return;
      let realName = "Farmer";
      let realMobile = "";
      let realEmail = "";
      let realLocation = selectedOrder.farmer_location || "";

      // 1. Try to read farmer contact info saved in requirement notes
      if (selectedOrder.requirement_id) {
        try {
          const { data: req } = await supabase
            .from("buyer_requirements")
            .select("notes, accepted_by")
            .eq("id", selectedOrder.requirement_id)
            .maybeSingle();

          if (req?.notes) {
            try {
              const parsed = JSON.parse(req.notes);
              if (parsed.farmer_name) realName = parsed.farmer_name;
              if (parsed.farmer_mobile) realMobile = parsed.farmer_mobile;
              if (parsed.farmer_email) realEmail = parsed.farmer_email;
              if (parsed.farmer_location) realLocation = parsed.farmer_location;
            } catch {
              // Not JSON
            }
          }
        } catch {
          // ignore
        }
      }

      // 2. Query farmer profile
      if (selectedOrder.farmer_id) {
        try {
          const { data: profile } = await supabase
            .from("profiles")
            .select("name, mobile, email, location")
            .eq("id", selectedOrder.farmer_id)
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

      setFarmerContact({
        name: realName,
        mobile: realMobile || "Not provided during registration",
        email: realEmail || "Not provided during registration",
        location: realLocation || "Not provided",
      });
    }
    void loadFarmerContact();
  }, [selectedOrder]);

  const [orderActionLoading, setOrderActionLoading] =
    useState(false);

  const [orderMessage, setOrderMessage] =
    useState("");

  useEffect(() => {
    async function loadDashboardData() {
      await Promise.all([
        loadLots(),
        loadBuyerRequirement(),
        loadBuyerOrders(),
      ]);

      setLoading(false);
    }

    void loadDashboardData();
  }, []);

  async function loadLots() {
    const { data, error } = await supabase
      .from("lots")
      .select(
        "id, farmer_id, crop, quantity_kg, quality_grade, expected_price_per_kg, market_name, location, status, created_at",
      )
      .eq("status", "Available")
      .order("created_at", {
        ascending: false,
      });

    if (error) {
      console.error(
        "Buyer lots error:",
        error,
      );
    }

    setLots(data || []);
  }

  async function loadBuyerRequirement() {
    setRequirementLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setRequirementLoading(false);
      return;
    }

    const {
      data: profile,
      error: profileError,
    } = await supabase
      .from("profiles")
      .select("name, location")
      .eq("id", user.id)
      .single();

    if (profileError) {
      console.error(
        "Buyer profile error:",
        profileError,
      );
    }

    setBuyerName(
      profile?.name || "Buyer",
    );

    setBuyerLocation(
      profile?.location || "",
    );

    const {
      data: requirementData,
      error: requirementError,
    } = await supabase
      .from("buyer_requirements")
      .select("*")
      .eq("buyer_id", user.id)
      .order("created_at", {
        ascending: false,
      })
      .limit(1)
      .maybeSingle();

    if (requirementError) {
      console.error(
        "Buyer requirement error:",
        requirementError,
      );

      setRequirementLoading(false);
      return;
    }

    if (requirementData) {
      setRequirement(
        requirementData,
      );

      if (requirementData.buyer_name) {
        setBuyerName(
          requirementData.buyer_name,
        );
      }

      setBuyerLocation(
        requirementData.buyer_location || requirementData.location || "",
      );

      setCrop(
        requirementData.crop,
      );

      setRequiredQuantity(
        String(
          requirementData.quantity_kg ?? requirementData.required_quantity_kg ?? "",
        ),
      );

      setQualityRequirement(
        requirementData.quality_grade || requirementData.quality_requirement || "Grade A",
      );

      setOfferedPrice(
        String(
          requirementData.expected_price_per_kg ?? requirementData.offered_price_per_kg ?? "",
        ),
      );

      setRequirementNotes(
        requirementData.notes || requirementData.payment_terms || "",
      );
    }

    setRequirementLoading(false);
  }

  async function loadBuyerOrders() {
    setOrdersLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setOrders([]);
      setOrdersLoading(false);
      return;
    }

    const {
      data,
      error,
    } = await supabase
      .from("orders")
      .select(
        "id, requirement_id, buyer_id, farmer_id, crop, quantity_kg, quality_grade, agreed_price_per_kg, buyer_location, farmer_location, status, created_at, updated_at",
      )
      .eq("buyer_id", user.id)
      .order("created_at", {
        ascending: false,
      });

    if (error) {
      console.error(
        "Buyer orders error:",
        error,
      );

      setOrders([]);
      setOrdersLoading(false);
      return;
    }

    setOrders(data || []);
    setOrdersLoading(false);
  }

  async function handleSaveRequirement(
    e: React.FormEvent<HTMLFormElement>,
  ) {
    e.preventDefault();

    const quantity = Number(
      requiredQuantity,
    );

    const price = Number(
      offeredPrice,
    );

    const cleanBuyerName = buyerName.trim();
    const cleanBuyerLocation = buyerLocation.trim();

    if (!cleanBuyerName) {
      setRequirementMessage(
        "Please enter buyer name.",
      );
      return;
    }

    if (!cleanBuyerLocation) {
      setRequirementMessage(
        "Please enter buyer location.",
      );
      return;
    }

    if (
      quantity <= 0 ||
      price <= 0
    ) {
      setRequirementMessage(
        "Please enter valid quantity and price.",
      );
      return;
    }

    setRequirementSaving(true);
    setRequirementMessage("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setRequirementMessage(
        "Please login again before saving your requirement.",
      );

      setRequirementSaving(false);
      return;
    }

    const { data: myProfile } = await supabase
      .from("profiles")
      .select("name, mobile, email, location")
      .eq("id", user.id)
      .maybeSingle();

    const buyerContactPayload = JSON.stringify({
      buyer_name: cleanBuyerName,
      buyer_mobile: myProfile?.mobile || user.phone || "",
      buyer_email: myProfile?.email || user.email || "",
      buyer_location: cleanBuyerLocation,
      notes: requirementNotes.trim() || "",
    });

    const requirementData = {
      buyer_id: user.id,
      buyer_name: cleanBuyerName,
      crop: crop.trim(),
      quantity_kg: quantity,
      required_quantity_kg: quantity,
      quality_grade: qualityRequirement,
      quality_requirement: qualityRequirement,
      expected_price_per_kg: price,
      offered_price_per_kg: price,
      buyer_location: cleanBuyerLocation,
      location: cleanBuyerLocation,
      notes: requirementNotes.trim() || null,
      payment_terms: buyerContactPayload,
      distance_km: 0,
      is_verified: false,
      status: "Pending",
    };

    let error;

    if (requirement) {
      const result = await supabase
        .from("buyer_requirements")
        .update({
          buyer_name: cleanBuyerName,
          crop: requirementData.crop,
          quantity_kg: quantity,
          required_quantity_kg: quantity,
          quality_grade: qualityRequirement,
          quality_requirement: qualityRequirement,
          expected_price_per_kg: price,
          offered_price_per_kg: price,
          buyer_location: cleanBuyerLocation,
          location: cleanBuyerLocation,
          notes: requirementData.notes,
          payment_terms: requirementData.payment_terms,
          status: "Pending",
          accepted_by: null,
        })
        .eq("id", requirement.id)
        .eq("buyer_id", user.id);

      error = result.error;
    } else {
      const result = await supabase
        .from("buyer_requirements")
        .insert([
          requirementData,
        ])
        .select("*")
        .single();

      error = result.error;

      if (
        !error &&
        result.data
      ) {
        setRequirement(
          result.data,
        );
      }
    }

    if (error) {
      console.error(
        "Save buyer requirement error:",
        error,
      );

      setRequirementMessage(
        `Requirement save failed: ${error.message}`,
      );

      setRequirementSaving(false);
      return;
    }

    // Sync profile name and location
    void supabase
      .from("profiles")
      .update({
        name: cleanBuyerName,
        location: cleanBuyerLocation,
      })
      .eq("id", user.id);

    setRequirementMessage(
      "Requirement submitted successfully. Farmer dashboard par request chali gayi hai.",
    );

    setRequirementSaving(false);

    await loadBuyerRequirement();
  }

  function openOfferForm(
    lot: Lot,
  ) {
    setSelectedLot(lot);

    setOfferPrice(
      String(
        lot.expected_price_per_kg,
      ),
    );

    setOfferQuantity(
      String(
        lot.quantity_kg,
      ),
    );

    setOfferMessage("");
  }

  function closeOfferForm() {
    setSelectedLot(null);
    setOfferPrice("");
    setOfferQuantity("");
    setOfferMessage("");
  }

  async function handleMakeOffer(
    e: React.FormEvent<HTMLFormElement>,
  ) {
    e.preventDefault();

    if (!selectedLot) {
      return;
    }

    const price = Number(
      offerPrice,
    );

    const quantity = Number(
      offerQuantity,
    );

    if (
      price <= 0 ||
      quantity <= 0
    ) {
      setOfferMessage(
        "Please enter a valid price and quantity.",
      );
      return;
    }

    if (
      quantity >
      selectedLot.quantity_kg
    ) {
      setOfferMessage(
        `Maximum available quantity is ${selectedLot.quantity_kg} kg.`,
      );
      return;
    }

    setOfferSaving(true);
    setOfferMessage("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setOfferMessage(
        "Please login again before making an offer.",
      );

      setOfferSaving(false);
      return;
    }

    const {
      error,
    } = await supabase
      .from("offers")
      .insert([
        {
          lot_id:
            selectedLot.id,
          buyer_id:
            user.id,
          offered_price_per_kg:
            price,
          quantity_kg:
            quantity,
          status: "Pending",
        },
      ]);

    if (error) {
      console.error(
        "Create offer error:",
        error,
      );

      setOfferMessage(
        `Offer failed: ${error.message}`,
      );

      setOfferSaving(false);
      return;
    }

    setOfferMessage(
      `Offer submitted successfully for Lot #${selectedLot.id}.`,
    );

    setOfferSaving(false);

    await loadLots();
  }

  async function handleCancelOrder(
    order: BuyerOrder,
  ) {
    if (
      order.status === "Delivered" ||
      order.status === "Cancelled"
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Cancel Order #${order.id}? This action cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    setOrderActionLoading(true);
    setOrderMessage("");

    const {
      error,
    } = await supabase
      .from("orders")
      .update({
        status: "Cancelled",
      })
      .eq("id", order.id)
      .eq("buyer_id", order.buyer_id);

    if (error) {
      console.error(
        "Cancel order error:",
        error,
      );

      setOrderMessage(
        `Order cancellation failed: ${error.message}`,
      );

      setOrderActionLoading(false);
      return;
    }

    const updatedOrder = {
      ...order,
      status: "Cancelled",
    };

    setOrders((current) =>
      current.map((item) =>
        item.id === order.id
          ? updatedOrder
          : item,
      ),
    );

    setSelectedOrder(
      updatedOrder,
    );

    setOrderMessage(
      "Order cancelled successfully.",
    );

    setOrderActionLoading(false);
  }

  async function handleMarkDelivered(
    order: BuyerOrder,
  ) {
    if (
      order.status !== "In Transit"
    ) {
      setOrderMessage(
        "Order can be marked Delivered only after the farmer marks it In Transit.",
      );
      return;
    }

    const confirmed = window.confirm(
      `Mark Order #${order.id} as Delivered?`,
    );

    if (!confirmed) {
      return;
    }

    setOrderActionLoading(true);
    setOrderMessage("");

    const {
      error,
    } = await supabase
      .from("orders")
      .update({
        status: "Delivered",
      })
      .eq("id", order.id)
      .eq("buyer_id", order.buyer_id);

    if (error) {
      console.error(
        "Mark delivered error:",
        error,
      );

      setOrderMessage(
        `Could not update order: ${error.message}`,
      );

      setOrderActionLoading(false);
      return;
    }

    const updatedOrder = {
      ...order,
      status: "Delivered",
    };

    setOrders((current) =>
      current.map((item) =>
        item.id === order.id
          ? updatedOrder
          : item,
      ),
    );

    setSelectedOrder(
      updatedOrder,
    );

    setOrderMessage(
      "Order marked as delivered successfully.",
    );

    setOrderActionLoading(false);
  }

  async function handleLogout() {
    const {
      error,
    } =
      await supabase.auth.signOut();

    if (error) {
      console.error(
        "Logout error:",
        error,
      );

      alert(
        `Logout failed: ${error.message}`,
      );

      return;
    }

    localStorage.removeItem(
      "kisanmitra_user",
    );

    navigate({
      to: "/login",
    });
  }

  const tomatoLots =
    lots.filter(
      (lot) =>
        lot.crop
          .toLowerCase() ===
        "tomato",
    );

  const totalSupply =
    lots.reduce(
      (total, lot) =>
        total +
        Number(
          lot.quantity_kg,
        ),
      0,
    );

  const activeOrders =
    orders.filter(
      (order) =>
        order.status !==
          "Cancelled" &&
        order.status !==
          "Delivered",
    );

  const totalOrders =
    activeOrders.length;

  const pendingRequirement =
    requirement?.status ===
    "Pending";

  const acceptedRequirement =
    requirement?.status ===
    "Accepted";

  const rejectedRequirement =
    requirement?.status ===
    "Rejected";

  function getOrderStatusClass(
    status: string,
  ) {
    if (
      status === "Delivered"
    ) {
      return "bg-green-100 text-green-800";
    }

    if (
      status === "Cancelled"
    ) {
      return "bg-red-100 text-red-800";
    }

    if (
      status === "In Transit"
    ) {
      return "bg-blue-100 text-blue-800";
    }

    if (
      status === "Ready for Dispatch"
    ) {
      return "bg-purple-100 text-purple-800";
    }

    if (
      status === "Processing"
    ) {
      return "bg-yellow-100 text-yellow-800";
    }

    return "bg-primary-soft text-primary-strong";
  }

  function getStatusIndex(
    status: string,
  ) {
    return ORDER_STATUSES.indexOf(
      status,
    );
  }

  return (
    <DashboardShell role="Buyer">
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-5 font-semibold hover:bg-muted"
        >
          <ArrowLeft className="size-4" />
          Public Site
        </Link>

        <button
          type="button"
          onClick={
            handleLogout
          }
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-5 font-semibold hover:bg-muted"
        >
          <LogOut className="size-4" />
          Logout
        </button>
      </div>

      {/* =====================================================
          MY BUYER REQUIREMENT
      ====================================================== */}

      <DashboardSection title="My Buyer Requirement">
        {requirementLoading ? (
          <div className="rounded-lg border border-border bg-card p-6">
            <p className="text-sm text-muted-foreground">
              Loading your buyer requirement...
            </p>
          </div>
        ) : (
          <div className="rounded-lg border border-border bg-card p-5 shadow-sm sm:p-7">
            <div className="mb-6">
              <p className="text-xs font-bold uppercase text-primary">
                Real Buyer Data
              </p>

              <h2 className="mt-1 text-2xl font-extrabold">
                {requirement
                  ? "Update Your Requirement"
                  : "Create Your Requirement"}
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Submit your crop requirement. It will be sent to the farmer dashboard for review.
              </p>
            </div>

            {requirement && (
              <div className="mb-6 rounded-lg border border-border bg-muted p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase text-muted-foreground">
                      Request Status
                    </p>

                    <p className="mt-1 text-lg font-extrabold">
                      {requirement.status}
                    </p>
                  </div>

                  {pendingRequirement && (
                    <span className="inline-flex items-center gap-2 rounded-full bg-yellow-100 px-3 py-2 text-xs font-bold text-yellow-800">
                      <Clock3 className="size-4" />
                      Waiting for Farmer
                    </span>
                  )}

                  {acceptedRequirement && (
                    <span className="inline-flex items-center gap-2 rounded-full bg-green-100 px-3 py-2 text-xs font-bold text-green-800">
                      <CheckCircle2 className="size-4" />
                      Accepted
                    </span>
                  )}

                  {rejectedRequirement && (
                    <span className="inline-flex items-center gap-2 rounded-full bg-red-100 px-3 py-2 text-xs font-bold text-red-800">
                      <XCircle className="size-4" />
                      Rejected
                    </span>
                  )}
                </div>
              </div>
            )}

            <form
              className="grid gap-4"
              onSubmit={
                handleSaveRequirement
              }
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-2">
                  <span className="text-sm font-semibold">
                    Buyer Name
                  </span>

                  <input
                    value={buyerName}
                    onChange={(e) =>
                      setBuyerName(
                        e.target.value,
                      )
                    }
                    placeholder="Example: Ramu Singh"
                    className="min-h-11 rounded-lg border border-border bg-background px-3 outline-none focus:border-primary"
                  />
                </label>

                <label className="grid gap-2">
                  <span className="text-sm font-semibold">
                    Location
                  </span>

                  <input
                    value={
                      buyerLocation
                    }
                    onChange={(e) =>
                      setBuyerLocation(
                        e.target.value,
                      )
                    }
                    placeholder="Example: Ghaziabad"
                    required
                    className="min-h-11 rounded-lg border border-border bg-background px-3 outline-none focus:border-primary"
                  />
                </label>

                <label className="grid gap-2">
                  <span className="text-sm font-semibold">
                    Crop Required
                  </span>

                  <select
                    value={crop}
                    onChange={(e) =>
                      setCrop(
                        e.target.value,
                      )
                    }
                    className="min-h-11 rounded-lg border border-border bg-background px-3 outline-none focus:border-primary"
                  >
                    {CROPS.map(
                      (cropName) => (
                        <option
                          key={
                            cropName
                          }
                          value={
                            cropName
                          }
                        >
                          {cropName}
                        </option>
                      ),
                    )}
                  </select>
                </label>

                <label className="grid gap-2">
                  <span className="text-sm font-semibold">
                    Required Quantity (kg)
                  </span>

                  <input
                    type="number"
                    min="1"
                    value={
                      requiredQuantity
                    }
                    onChange={(e) =>
                      setRequiredQuantity(
                        e.target.value,
                      )
                    }
                    required
                    className="min-h-11 rounded-lg border border-border bg-background px-3 outline-none focus:border-primary"
                  />
                </label>

                <label className="grid gap-2">
                  <span className="text-sm font-semibold">
                    Quality Requirement
                  </span>

                  <select
                    value={
                      qualityRequirement
                    }
                    onChange={(e) =>
                      setQualityRequirement(
                        e.target.value,
                      )
                    }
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
                    Offered Price (₹/kg)
                  </span>

                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    value={
                      offeredPrice
                    }
                    onChange={(e) =>
                      setOfferedPrice(
                        e.target.value,
                      )
                    }
                    required
                    className="min-h-11 rounded-lg border border-border bg-background px-3 outline-none focus:border-primary"
                  />
                </label>

                <label className="grid gap-2 sm:col-span-2">
                  <span className="text-sm font-semibold">
                    Additional Requirement
                  </span>

                  <textarea
                    value={
                      requirementNotes
                    }
                    onChange={(e) =>
                      setRequirementNotes(
                        e.target.value,
                      )
                    }
                    placeholder="Example: Need fresh Grade A tomatoes, pickup preferred..."
                    rows={3}
                    className="rounded-lg border border-border bg-background px-3 py-3 outline-none focus:border-primary"
                  />
                </label>
              </div>

              <div className="rounded-lg bg-muted p-4">
                <p className="text-sm font-semibold">
                  Requirement Preview
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  {crop} ·{" "}
                  {requiredQuantity ||
                    0}{" "}
                  kg ·{" "}
                  {
                    qualityRequirement
                  }{" "}
                  · ₹
                  {offeredPrice ||
                    0}
                  /kg ·{" "}
                  {buyerLocation ||
                    "Location not set"}
                </p>
              </div>

              <button
                type="submit"
                disabled={
                  requirementSaving
                }
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Save className="size-4" />

                {requirementSaving
                  ? "Submitting..."
                  : requirement
                    ? "Update Requirement"
                    : "Submit Requirement"}
              </button>

              {requirementMessage && (
                <div className="rounded-lg bg-primary-soft p-4 text-sm font-semibold text-primary-strong">
                  {requirementMessage}
                </div>
              )}
            </form>
          </div>
        )}
      </DashboardSection>

      {/* =====================================================
          PROCUREMENT OVERVIEW
      ====================================================== */}

      <DashboardSection title="Procurement Overview">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Available Lots"
            value={String(
              lots.length,
            )}
            note="Live farmer lots"
            icon={
              <PackageSearch />
            }
          />

          <MetricCard
            label="Tomato Lots"
            value={String(
              tomatoLots.length,
            )}
            note="Available tomato supply"
            icon={
              <ClipboardList />
            }
          />

          <MetricCard
            label="Active Purchases"
            value={String(
              totalOrders,
            )}
            note="Active farmer orders"
            icon={
              <ShoppingCart />
            }
          />

          <MetricCard
            label="Farmer Supply"
            value={`${totalSupply.toLocaleString(
              "en-IN",
            )} kg`}
            note="Total available quantity"
            icon={
              <PackageSearch />
            }
          />
        </div>
      </DashboardSection>

      {/* =====================================================
          MY ACCEPTED ORDERS
      ====================================================== */}

      <DashboardSection title="My Accepted Orders">
        {ordersLoading ? (
          <div className="rounded-lg border border-border bg-card p-6">
            <p className="text-sm text-muted-foreground">
              Loading your orders...
            </p>
          </div>
        ) : orders.length ===
          0 ? (
          <div className="rounded-lg border border-border bg-card p-6">
            <p className="font-semibold">
              No accepted orders yet.
            </p>

            <p className="mt-1 text-sm text-muted-foreground">
              Jab farmer aapki requirement accept karega, order details yahan dikhengi.
            </p>
          </div>
        ) : (
          <div className="grid gap-4">
            {orders.map(
              (order) => (
                <button
                  key={order.id}
                  type="button"
                  onClick={() =>
                    setSelectedOrder(
                      order,
                    )
                  }
                  className="w-full rounded-lg border border-border bg-card p-5 text-left shadow-sm transition hover:border-primary hover:shadow-md"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold uppercase text-primary">
                        Order #{order.id}
                      </p>

                      <h3 className="mt-1 text-xl font-extrabold">
                        {order.crop}
                      </h3>

                      <p className="mt-1 text-sm text-muted-foreground">
                        {
                          order.quantity_kg
                        }{" "}
                        kg ·{" "}
                        {
                          order.quality_grade
                        }
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-bold ${getOrderStatusClass(
                        order.status,
                      )}`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Agreed Price
                      </p>

                      <p className="font-bold">
                        ₹
                        {Number(
                          order.agreed_price_per_kg,
                        ).toFixed(
                          2,
                        )}
                        /kg
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground">
                        Farmer Location
                      </p>

                      <p className="font-bold">
                        {
                          order.farmer_location
                        }
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground">
                        Delivery Location
                      </p>

                      <p className="font-bold">
                        {
                          order.buyer_location
                        }
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 text-xs font-semibold text-primary">
                    Click to view complete order details →
                  </p>
                </button>
              ),
            )}
          </div>
        )}
      </DashboardSection>

      {/* =====================================================
          MATCHING FARMER LOTS
      ====================================================== */}

      <DashboardSection title="Matching Farmer Lots">
        {loading ? (
          <div className="rounded-lg border border-border bg-card p-6">
            <p className="text-sm text-muted-foreground">
              Loading farmer lots...
            </p>
          </div>
        ) : lots.length ===
          0 ? (
          <div className="rounded-lg border border-border bg-card p-6">
            <p className="font-semibold">
              No farmer lots available.
            </p>

            <p className="mt-1 text-sm text-muted-foreground">
              New farmer lots will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="p-4">
                    Lot
                  </th>

                  <th className="p-4">
                    Produce
                  </th>

                  <th className="p-4">
                    Quantity
                  </th>

                  <th className="p-4">
                    Quality
                  </th>

                  <th className="p-4">
                    Location
                  </th>

                  <th className="p-4">
                    Expected Price
                  </th>

                  <th className="p-4">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody>
                {lots.map(
                  (lot) => (
                    <tr
                      key={lot.id}
                      className="border-t border-border"
                    >
                      <td className="p-4 font-bold">
                        #{lot.id}
                      </td>

                      <td className="p-4 font-semibold">
                        {lot.crop}
                      </td>

                      <td className="p-4">
                        {Number(
                          lot.quantity_kg,
                        ).toLocaleString(
                          "en-IN",
                        )}{" "}
                        kg
                      </td>

                      <td className="p-4">
                        {
                          lot.quality_grade
                        }
                      </td>

                      <td className="p-4">
                        {lot.location ||
                          "Not specified"}
                      </td>

                      <td className="p-4 font-bold text-primary">
                        ₹
                        {Number(
                          lot.expected_price_per_kg,
                        ).toFixed(
                          2,
                        )}
                        /kg
                      </td>

                      <td className="p-4">
                        <Button
                          onClick={() =>
                            openOfferForm(
                              lot,
                            )
                          }
                        >
                          Make Offer
                        </Button>
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        )}
      </DashboardSection>

      {/* =====================================================
          OFFER FORM
      ====================================================== */}

      {selectedLot && (
        <section className="mt-8 rounded-lg border border-primary/30 bg-card p-5 shadow-lg sm:p-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase text-primary">
                Buyer Offer
              </p>

              <h2 className="mt-1 text-2xl font-extrabold">
                Make Offer for Lot #
                {
                  selectedLot.id
                }
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                {
                  selectedLot.crop
                }{" "}
                ·{" "}
                {
                  selectedLot.quantity_kg
                }{" "}
                kg ·{" "}
                {
                  selectedLot.quality_grade
                }
              </p>
            </div>

            <button
              type="button"
              onClick={
                closeOfferForm
              }
              className="grid size-10 shrink-0 place-items-center rounded-lg hover:bg-muted"
              aria-label="Close offer form"
            >
              <X className="size-5" />
            </button>
          </div>

          <form
            className="mt-6 grid gap-4"
            onSubmit={
              handleMakeOffer
            }
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2">
                <span className="text-sm font-semibold">
                  Offer Price (₹/kg)
                </span>

                <input
                  name="offerPrice"
                  type="number"
                  min="1"
                  step="0.01"
                  value={
                    offerPrice
                  }
                  onChange={(e) =>
                    setOfferPrice(
                      e.target.value,
                    )
                  }
                  required
                  className="min-h-11 rounded-lg border border-border bg-background px-3 outline-none focus:border-primary"
                />
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-semibold">
                  Quantity (kg)
                </span>

                <input
                  name="offerQuantity"
                  type="number"
                  min="1"
                  step="1"
                  max={
                    selectedLot.quantity_kg
                  }
                  value={
                    offerQuantity
                  }
                  onChange={(e) =>
                    setOfferQuantity(
                      e.target.value,
                    )
                  }
                  required
                  className="min-h-11 rounded-lg border border-border bg-background px-3 outline-none focus:border-primary"
                />
              </label>
            </div>

            <div className="rounded-lg bg-muted p-4">
              <p className="text-sm font-semibold">
                Farmer's Expected Price
              </p>

              <p className="mt-1 text-lg font-bold text-primary">
                ₹
                {Number(
                  selectedLot.expected_price_per_kg,
                ).toFixed(
                  2,
                )}
                /kg
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                Available quantity:{" "}
                {
                  selectedLot.quantity_kg
                }{" "}
                kg
              </p>
            </div>

            <button
              type="submit"
              disabled={
                offerSaving
              }
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
            >
              {offerSaving
                ? "Submitting Offer..."
                : "Submit Offer"}
            </button>

            {offerMessage && (
              <div className="rounded-lg bg-primary-soft p-4 text-sm font-semibold text-primary-strong">
                {
                  offerMessage
                }
              </div>
            )}
          </form>
        </section>
      )}

      {/* =====================================================
          ORDER DETAILS POPUP
      ====================================================== */}

      {selectedOrder && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 px-4 py-6 backdrop-blur-sm">
          <div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={() => {
                setSelectedOrder(
                  null,
                );
                setOrderMessage("");
              }}
              className="absolute right-4 top-4 grid size-10 place-items-center rounded-lg hover:bg-muted"
              aria-label="Close order details"
            >
              <X className="size-5" />
            </button>

            <div className="pr-10">
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                Buyer Order
              </p>

              <h2 className="mt-1 text-2xl font-extrabold">
                Order #
                {
                  selectedOrder.id
                }
              </h2>

              <p className="mt-2 text-sm text-muted-foreground">
                Farmer ne aapki requirement accept kar li hai.
              </p>
            </div>

            {/* CURRENT STATUS */}

            <div className="mt-6 rounded-xl bg-primary-soft p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {selectedOrder.status ===
                  "Cancelled" ? (
                    <XCircle className="size-6 text-red-600" />
                  ) : selectedOrder.status ===
                    "Delivered" ? (
                    <CheckCircle2 className="size-6 text-green-600" />
                  ) : (
                    <Truck className="size-6 text-primary" />
                  )}

                  <div>
                    <p className="text-sm font-semibold">
                      Current Order Status
                    </p>

                    <p
                      className={`font-extrabold ${
                        selectedOrder.status ===
                        "Cancelled"
                          ? "text-red-700"
                          : selectedOrder.status ===
                              "Delivered"
                            ? "text-green-700"
                            : "text-primary-strong"
                      }`}
                    >
                      {
                        selectedOrder.status
                      }
                    </p>
                  </div>
                </div>

                <span
                  className={`rounded-full px-4 py-2 text-xs font-bold ${getOrderStatusClass(
                    selectedOrder.status,
                  )}`}
                >
                  {
                    selectedOrder.status
                  }
                </span>
              </div>
            </div>

            {/* ORDER TIMELINE */}

            <div className="mt-6 rounded-xl border border-border p-5">
              <h3 className="font-extrabold">
                Order Progress
              </h3>

              <div className="mt-5 grid gap-4">
                {ORDER_STATUSES.map(
                  (
                    status,
                    index,
                  ) => {
                    const currentIndex =
                      getStatusIndex(
                        selectedOrder.status,
                      );

                    const reached =
                      currentIndex >=
                      index;

                    return (
                      <div
                        key={
                          status
                        }
                        className="flex items-center gap-3"
                      >
                        <div
                          className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold ${
                            reached
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {reached ? (
                            <CheckCircle2 className="size-4" />
                          ) : (
                            index +
                            1
                          )}
                        </div>

                        <div className="min-w-0">
                          <p
                            className={`text-sm font-bold ${
                              reached
                                ? "text-foreground"
                                : "text-muted-foreground"
                            }`}
                          >
                            {status}
                          </p>

                          {status ===
                            "Accepted" && (
                            <p className="text-xs text-muted-foreground">
                              Farmer accepted the buyer requirement.
                            </p>
                          )}

                          {status ===
                            "Processing" && (
                            <p className="text-xs text-muted-foreground">
                              Farmer is preparing the order.
                            </p>
                          )}

                          {status ===
                            "Ready for Dispatch" && (
                            <p className="text-xs text-muted-foreground">
                              Order is ready for transportation.
                            </p>
                          )}

                          {status ===
                            "In Transit" && (
                            <p className="text-xs text-muted-foreground">
                              Order is on the way to buyer.
                            </p>
                          )}

                          {status ===
                            "Delivered" && (
                            <p className="text-xs text-muted-foreground">
                              Buyer has received the order.
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  },
                )}

                {selectedOrder.status ===
                  "Cancelled" && (
                  <div className="mt-2 flex items-center gap-3 rounded-lg bg-red-50 p-3">
                    <div className="grid size-9 shrink-0 place-items-center rounded-full bg-red-100 text-red-700">
                      <XCircle className="size-4" />
                    </div>

                    <div>
                      <p className="text-sm font-bold text-red-700">
                        Order Cancelled
                      </p>

                      <p className="text-xs text-red-600">
                        This order will not proceed further.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ORDER DETAILS */}

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-border p-4">
                <p className="text-xs font-semibold text-muted-foreground">
                  Crop
                </p>

                <p className="mt-1 text-lg font-bold">
                  {
                    selectedOrder.crop
                  }
                </p>
              </div>

              <div className="rounded-lg border border-border p-4">
                <p className="text-xs font-semibold text-muted-foreground">
                  Quantity
                </p>

                <p className="mt-1 text-lg font-bold">
                  {
                    selectedOrder.quantity_kg
                  }{" "}
                  kg
                </p>
              </div>

              <div className="rounded-lg border border-border p-4">
                <p className="text-xs font-semibold text-muted-foreground">
                  Quality
                </p>

                <p className="mt-1 text-lg font-bold">
                  {
                    selectedOrder.quality_grade
                  }
                </p>
              </div>

              <div className="rounded-lg border border-border p-4">
                <p className="text-xs font-semibold text-muted-foreground">
                  Agreed Price
                </p>

                <p className="mt-1 text-lg font-bold text-primary">
                  ₹
                  {Number(
                    selectedOrder.agreed_price_per_kg,
                  ).toFixed(
                    2,
                  )}
                  /kg
                </p>
              </div>
            </div>

            {/* CONNECTED FARMER DETAILS - UNLOCKED ON ACCEPTANCE */}
            {selectedOrder.status !== "Pending" ? (
              <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-50/50 p-5 dark:bg-emerald-950/20">
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex size-7 items-center justify-center rounded-full bg-emerald-600 text-white">
                    <ShieldCheck className="size-4" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-base text-foreground">
                      Connected Farmer Details (किसान संपर्क विवरण)
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      Order Accepted! You can directly contact the farmer to coordinate dispatch and delivery.
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 text-sm mt-3">
                  <div className="flex items-center gap-2.5 rounded-lg border border-border bg-card p-3">
                    <User className="size-4 text-primary shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Farmer Name</p>
                      <p className="font-bold text-foreground">
                        {farmerContact?.name || "Verified Farmer"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-lg border border-border bg-card p-3">
                    <Phone className="size-4 text-emerald-600 shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Contact Number</p>
                      {farmerContact?.mobile && farmerContact.mobile !== "Not provided during registration" ? (
                        <a
                          href={`tel:${farmerContact.mobile}`}
                          className="font-bold text-primary hover:underline"
                        >
                          {farmerContact.mobile}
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
                      {farmerContact?.email && farmerContact.email !== "Not provided during registration" ? (
                        <a
                          href={`mailto:${farmerContact.email}`}
                          className="font-bold text-primary hover:underline"
                        >
                          {farmerContact.email}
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
                      <p className="text-xs text-muted-foreground">Farm / Pickup Location</p>
                      <p className="font-bold text-foreground">
                        {selectedOrder.farmer_location || farmerContact?.location || "Not specified"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 rounded-lg border border-dashed border-border bg-muted/40 p-4 text-center text-xs text-muted-foreground">
                🔒 Farmer contact details will be unlocked once this order is accepted.
              </div>
            )}

            {/* LOCATION + EMBEDDED GOOGLE ROUTE */}

            <div className="mt-6 rounded-xl border border-border p-5">
              <div className="flex items-center gap-2">
                <MapPinned className="size-5 text-primary" />

                <h3 className="font-extrabold">
                  Farmer → Buyer Route
                </h3>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg bg-muted p-4">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Farmer Location
                  </p>

                  <p className="mt-1 font-bold">
                    {
                      selectedOrder.farmer_location ||
                      "Location not available"
                    }
                  </p>
                </div>

                <div className="rounded-lg bg-muted p-4">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Buyer Location
                  </p>

                  <p className="mt-1 font-bold">
                    {
                      selectedOrder.buyer_location ||
                      "Location not available"
                    }
                  </p>
                </div>
              </div>

              {selectedOrder.farmer_location?.trim() &&
                selectedOrder.buyer_location?.trim() ? (
                <div className="mt-5">
                  <GoogleRouteMap
                    origin={
                      selectedOrder.farmer_location
                    }
                    destination={
                      selectedOrder.buyer_location
                    }
                    height="380px"
                  />
                </div>
              ) : (
                <div className="mt-5 rounded-lg bg-yellow-50 p-4 text-sm font-semibold text-yellow-800">
                  Farmer aur buyer location available nahi hai, isliye route map load nahi ho sakta.
                </div>
              )}

              <div className="mt-4 rounded-lg bg-muted p-4">
                <p className="text-sm font-semibold">
                  Live Route Information
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  Map isi order ke farmer location se buyer location tak driving route calculate karta hai.
                </p>
              </div>
            </div>

            {/* ORDER VALUE */}

            <div className="mt-6 rounded-lg bg-muted p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                Order Value
              </p>

              <p className="mt-1 text-2xl font-extrabold text-primary">
                ₹
                {(
                  Number(
                    selectedOrder.quantity_kg,
                  ) *
                  Number(
                    selectedOrder.agreed_price_per_kg,
                  )
                ).toLocaleString(
                  "en-IN",
                )}
              </p>
            </div>

            {/* ORDER ACTIONS */}

            {selectedOrder.status !==
              "Delivered" &&
              selectedOrder.status !==
                "Cancelled" && (
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={
                      orderActionLoading
                    }
                    onClick={() =>
                      handleCancelOrder(
                        selectedOrder,
                      )
                    }
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-red-300 bg-red-50 px-5 font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Ban className="size-4" />

                    {orderActionLoading
                      ? "Updating..."
                      : "Cancel Order"}
                  </button>

                  {selectedOrder.status ===
                    "In Transit" && (
                    <button
                      type="button"
                      disabled={
                        orderActionLoading
                      }
                      onClick={() =>
                        handleMarkDelivered(
                          selectedOrder,
                        )
                      }
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-green-600 px-5 font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <CheckCircle2 className="size-4" />

                      {orderActionLoading
                        ? "Updating..."
                        : "Mark as Delivered"}
                    </button>
                  )}
                </div>
              )}

            {selectedOrder.status ===
              "Accepted" && (
              <div className="mt-4 rounded-lg bg-yellow-50 p-4 text-sm font-semibold text-yellow-800">
                Farmer ko order process karna hai. Jab order In Transit hoga tab aap Delivered mark kar sakte hain.
              </div>
            )}

            {selectedOrder.status ===
              "Processing" && (
              <div className="mt-4 rounded-lg bg-yellow-50 p-4 text-sm font-semibold text-yellow-800">
                Farmer order prepare kar raha hai.
              </div>
            )}

            {selectedOrder.status ===
              "Ready for Dispatch" && (
              <div className="mt-4 rounded-lg bg-purple-50 p-4 text-sm font-semibold text-purple-800">
                Order dispatch ke liye ready hai.
              </div>
            )}

            {selectedOrder.status ===
              "In Transit" && (
              <div className="mt-4 rounded-lg bg-blue-50 p-4 text-sm font-semibold text-blue-800">
                🚚 Order transit mein hai. Delivery receive hone ke baad "Mark as Delivered" karein.
              </div>
            )}

            {selectedOrder.status ===
              "Delivered" && (
              <div className="mt-4 rounded-lg bg-green-50 p-4 text-sm font-semibold text-green-800">
                <CheckCircle2 className="mr-2 inline size-4" />
                Order successfully delivered.
              </div>
            )}

            {selectedOrder.status ===
              "Cancelled" && (
              <div className="mt-4 rounded-lg bg-red-50 p-4 text-sm font-semibold text-red-700">
                <XCircle className="mr-2 inline size-4" />
                This order has been cancelled and will not proceed further.
              </div>
            )}

            {orderMessage && (
              <div className="mt-4 rounded-lg bg-primary-soft p-4 text-sm font-semibold text-primary-strong">
                {orderMessage}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setSelectedOrder(
                  null,
                );
                setOrderMessage("");
              }}
              className="mt-6 min-h-11 w-full rounded-lg bg-primary px-5 font-semibold text-primary-foreground"
            >
              Close Order Details
            </button>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}