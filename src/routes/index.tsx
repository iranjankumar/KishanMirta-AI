import {
  createFileRoute,
  Link,
  useNavigate,
} from "@tanstack/react-router";

import {
  ArrowRight,
  BarChart3,
  Check,
  CircleHelp,
  LockKeyhole,
  LogIn,
  MapPinned,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Truck,
  Users,
} from "lucide-react";

import {
  useEffect,
  useState,
} from "react";

import type { LucideIcon } from "lucide-react";

import farmerImage from "@/assets/farmer-market.jpg";

import { LotForm } from "@/components/lot-form";

import {
  RecommendationCard,
  SectionTitle,
} from "@/components/market-components";

import { PublicLayout } from "@/components/site-shell";

import {
  Button,
  Field,
  Modal,
  SelectField,
} from "@/components/ui";

import { supabase } from "@/lib/supabase";
import {
  calculateMandiSellingOptions,
  type MandiSellingOption,
} from "@/utils/mandi-engine";

type MarketDemand = "Low" | "Medium" | "High";

type MarketRow = MandiSellingOption;

/*
 * All crops available in the current KisanMitra market_data table.
 * Dropdown use karne se spelling/case mismatch ka problem nahi hoga.
 */
const CROP_OPTIONS = [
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
] as const;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      {
        title:
          "KisanMitra AI | Smart Market Decisions for Farmers",
      },
      {
        name: "description",
        content:
          "KisanMitra AI helps farmers compare market opportunities, discover suitable buyers, understand price trends and estimate net realisation.",
      },
      {
        property: "og:title",
        content:
          "KisanMitra AI | Smart Market Decisions for Farmers",
      },
      {
        property: "og:description",
        content:
          "Compare markets, suitable buyers and expected earnings before selling.",
      },
      {
        property: "og:type",
        content: "website",
      },
      {
        name: "twitter:card",
        content: "summary_large_image",
      },
    ],
  }),
  component: Index,
});

function AnimatedHeroTitle({
  started,
}: {
  started: boolean;
}) {
  const firstLine = "Sell Smarter.";
  const secondLine = "Earn Better.";

  const letterClass = started
    ? "hero-letter inline-block animate-[heroLetter_650ms_cubic-bezier(.2,.8,.2,1)_both]"
    : "hero-letter inline-block opacity-100";

  return (
    <h1 className="mt-5 text-5xl font-extrabold leading-[0.95] tracking-tight sm:text-7xl lg:text-[6rem]">
      <span className="block">
        {Array.from(firstLine).map((char, index) => (
          <span
            key={`${char}-${index}`}
            className={letterClass}
            style={{
              animationDelay: started
                ? `${index * 55}ms`
                : undefined,
            }}
          >
            {char === " " ? "\u00a0" : char}
          </span>
        ))}
      </span>

      <span className="block text-accent">
        {Array.from(secondLine).map((char, index) => (
          <span
            key={`${char}-${index}`}
            className={letterClass}
            style={{
              animationDelay: started
                ? `${(firstLine.length + index) * 55 + 120}ms`
                : undefined,
            }}
          >
            {char === " " ? "\u00a0" : char}
          </span>
        ))}
      </span>
    </h1>
  );
}

function Index() {
  const navigate = useNavigate();

  const [analyzed, setAnalyzed] =
    useState(false);

  const [recommendation, setRecommendation] =
    useState<MarketRow | null>(null);

  const [comparisonRows, setComparisonRows] =
    useState<MarketRow[]>([]);

  const [analysisLoading, setAnalysisLoading] =
    useState(false);

  const [analysisError, setAnalysisError] =
    useState("");

  const [lotOpen, setLotOpen] =
    useState(false);

  const [buyerOpen, setBuyerOpen] =
    useState(false);

  const [dashboardPath, setDashboardPath] =
    useState<
      | "/dashboard/farmer"
      | "/dashboard/buyer"
      | "/dashboard/fpo"
      | null
    >(null);

  const [dashboardLabel, setDashboardLabel] =
    useState("Login to Dashboard");

  const [userRole, setUserRole] =
    useState<"Farmer" | "Buyer" | "FPO" | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [heroAnimationStarted, setHeroAnimationStarted] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);

  useEffect(() => {
    async function loadDashboardRole() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setUserRole(null);
        setDashboardPath(null);
        setDashboardLabel("Login to Dashboard");
        setHeroAnimationStarted(false);
        setLoginPromptOpen(true);
        setAuthReady(true);
        return;
      }

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("user_type")
        .eq("id", user.id)
        .single();

      if (error || !profile) {
        console.error(
          "Homepage profile error:",
          error,
        );

        await supabase.auth.signOut();

        setUserRole(null);
        setDashboardPath(null);
        setDashboardLabel("Login to Dashboard");

        setLoginError(
          "Your profile could not be loaded. Please login again.",
        );

        setAuthReady(true);
        return;
      }

      setLoginPromptOpen(false);
      setHeroAnimationStarted(true);

      if (profile.user_type === "Farmer") {
        setUserRole("Farmer");
        setDashboardPath("/dashboard/farmer");
        setDashboardLabel("Open Farmer Dashboard");
      } else if (profile.user_type === "Buyer") {
        setUserRole("Buyer");
        setDashboardPath("/dashboard/buyer");
        setDashboardLabel("Open Buyer Dashboard");
      } else if (profile.user_type === "FPO") {
        setUserRole("FPO");
        setDashboardPath("/dashboard/fpo");
        setDashboardLabel("Open FPO Dashboard");
      } else {
        await supabase.auth.signOut();

        setUserRole(null);
        setDashboardPath(null);
        setDashboardLabel("Login to Dashboard");
      }

      setAuthReady(true);
    }

    loadDashboardRole();

    // Pre-calculate default selling options based on Live Market Intelligence
    const initial = calculateMandiSellingOptions({
      crop: "Tomato",
      quantityKg: 500,
      quality: "Grade A",
      location: "Ghaziabad",
    });
    setRecommendation(initial.bestOption);
    setComparisonRows(initial.allOptions);
    setAnalyzed(true);
  }, []);

  useEffect(() => {
    if (userRole === "Farmer" || userRole === null) {
      return;
    }

    const hideNonFarmerLotAction = () => {
      document.querySelectorAll("button").forEach((button) => {
        if (
          button.textContent?.includes(
            "Create Digital Lot",
          )
        ) {
          button.classList.add("hidden");
        }
      });
    };

    hideNonFarmerLotAction();

    const observer = new MutationObserver(
      hideNonFarmerLotAction,
    );

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => observer.disconnect();
  }, [userRole]);

  async function handleHomeLogin(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setLoginLoading(true);
    setLoginError("");

    const { data, error } =
      await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword,
      });

    if (error || !data.user) {
      setLoginError(
        error?.message ||
          "Login failed. Please check your details.",
      );

      setLoginLoading(false);
      return;
    }

    const {
      data: profile,
      error: profileError,
    } = await supabase
      .from("profiles")
      .select("user_type")
      .eq("id", data.user.id)
      .single();

    if (profileError || !profile) {
      await supabase.auth.signOut();

      setLoginError(
        "Profile not found. Please complete registration first.",
      );

      setLoginLoading(false);
      return;
    }

    if (profile.user_type === "Farmer") {
      setUserRole("Farmer");
      setDashboardPath("/dashboard/farmer");
      setDashboardLabel("Open Farmer Dashboard");
    } else if (profile.user_type === "Buyer") {
      setUserRole("Buyer");
      setDashboardPath("/dashboard/buyer");
      setDashboardLabel("Open Buyer Dashboard");
    } else if (profile.user_type === "FPO") {
      setUserRole("FPO");
      setDashboardPath("/dashboard/fpo");
      setDashboardLabel("Open FPO Dashboard");
    } else {
      await supabase.auth.signOut();

      setLoginError(
        "Unknown account role. Please register again.",
      );

      setLoginLoading(false);
      return;
    }

    setLoginPromptOpen(false);
    setHeroAnimationStarted(true);
    setLoginPassword("");
    setLoginLoading(false);
  }

  function handleDashboardClick() {
    if (dashboardPath) {
      navigate({
        to: dashboardPath,
      });

      return;
    }

    navigate({
      to: "/login",
    });
  }

  const scrollToDemo = () =>
    document
      .getElementById("selling-demo")
      ?.scrollIntoView({
        behavior: "smooth",
      });

  const questions = [
    "Where should I sell?",
    "Which buyer is suitable?",
    "What will I actually earn after transportation costs?",
    "Should I sell now or consider another selling window?",
    "Is the buyer reliable?",
  ];

  const features = [
    [Search, "AI Buyer Matching"],
    [TrendingUp, "Price Intelligence"],
    [BarChart3, "Net Realisation"],
    [MapPinned, "Market Comparison"],
    [Truck, "Logistics Awareness"],
    [ShieldCheck, "Verified Buyer Profiles"],
    [Users, "Digital Lot Management"],
    [Sparkles, "Smart Alerts"],
  ] as const;

  const solution: [
    LucideIcon,
    string,
    string
  ][] = [
    [
      MapPinned,
      "Where to sell",
      "Compare suitable markets and buyers based on price, distance and other relevant factors.",
    ],
    [
      TrendingUp,
      "When to sell",
      "Understand historical price trends and estimated selling windows.",
    ],
    [
      Users,
      "To whom to sell",
      "Discover buyers whose crop, quantity and quality requirements match your produce.",
    ],
  ];

  const featureCopy = [
    "Match your produce with suitable buyers based on price, quantity, quality, distance and demand.",
    "Understand historical market trends and estimated selling windows.",
    "Compare what you may actually receive after transportation and other selling costs.",
    "Compare nearby markets using price, distance and estimated earnings.",
    "Include estimated transportation costs before choosing a selling option.",
    "View buyer requirements, verification status, demand and payment information.",
    "Create a structured produce lot with crop, quantity, quality and availability details.",
    "Receive alerts for relevant buyer demand, market movement and important transaction updates.",
  ];

  if (!authReady) {
    return (
      <div className="min-h-screen bg-background" />
    );
  }

  return (
    <PublicLayout>
      <style>{`
        @keyframes heroLetter {
          0% {
            opacity: 0;
            transform: translateY(18px) scale(0.65);
          }
          55% {
            opacity: 1;
            transform: translateY(-4px) scale(1.12);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .hero-letter {
            animation: none !important;
            opacity: 1 !important;
            transform: none !important;
          }
        }
      `}</style>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-border">
        <img
          src={farmerImage}
          width={1600}
          height={1000}
          className="absolute inset-0 h-full w-full object-cover object-center"
          alt="Farmer using KisanMitra AI"
        />

        <div className="relative mx-auto flex min-h-[610px] max-w-7xl items-center px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl text-white">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/75">
              KisanMitra AI
            </p>

            <AnimatedHeroTitle
              started={heroAnimationStarted}
            />

            <p className="mt-6 max-w-xl text-base leading-7 text-white/85 sm:text-lg">
              Compare market opportunities, buyer requirements and estimated
              net earnings before you sell your crop.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                onClick={scrollToDemo}
                className="min-h-12 bg-accent px-6 text-accent-foreground shadow-lg hover:brightness-95"
              >
                Find Best Selling Option
                <ArrowRight className="size-4" />
              </Button>

              <Link
                to="/how-it-works"
                className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white/35 bg-white/10 px-6 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/15"
              >
                How It Works
              </Link>
            </div>

            <div className="mt-7 flex items-center gap-2 text-sm text-white/70">
              <ShieldCheck className="size-4 text-accent" />
              Market-based decision support for Farmers, Buyers and FPOs
            </div>
          </div>

          {/* HERO QUICK ACTIONS */}
          <div className="pointer-events-none absolute inset-0 hidden lg:block">
            <div className="pointer-events-auto absolute right-[-1.5%] top-[17%] flex w-[132px] flex-col gap-1.5">
              <button
                type="button"
                onClick={scrollToDemo}
                className="flex w-full items-center gap-1.5 rounded-full border border-white/60 bg-white/90 px-2 py-1.5 shadow-lg backdrop-blur-md transition hover:scale-[1.02] hover:bg-white"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-green-100 text-primary">
                  <TrendingUp className="size-3" />
                </span>

                <span className="text-left text-[10px] font-bold text-foreground">
                  Better Prices
                </span>
              </button>

              <Link
                to="/find-buyers"
                className="flex w-full items-center gap-1.5 rounded-full border border-white/60 bg-white/90 px-2 py-1.5 shadow-lg backdrop-blur-md transition hover:scale-[1.02] hover:bg-white"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-green-100 text-primary">
                  <Users className="size-3" />
                </span>

                <span className="text-left text-[10px] font-bold text-foreground">
                  Verified Buyers
                </span>
              </Link>

              <Link
                to="/market-intelligence"
                className="flex w-full items-center gap-1.5 rounded-full border border-white/60 bg-white/90 px-2 py-1.5 shadow-lg backdrop-blur-md transition hover:scale-[1.02] hover:bg-white"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-green-100 text-primary">
                  <MapPinned className="size-3" />
                </span>

                <span className="text-left text-[10px] font-bold leading-tight text-foreground">
                  Market Comparison
                </span>
              </Link>

              <button
                type="button"
                onClick={scrollToDemo}
                className="flex w-full items-center gap-1.5 rounded-full border border-white/60 bg-white/90 px-2 py-1.5 shadow-lg backdrop-blur-md transition hover:scale-[1.02] hover:bg-white"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-green-100 text-primary">
                  <BarChart3 className="size-3" />
                </span>

                <span className="text-left text-[10px] font-bold text-foreground">
                  Higher Earnings
                </span>
              </button>
            </div>
          </div>

          {/* SMALL UPWARD GREEN CORNER ARCS */}
        </div>
      </section>

      {/* CHALLENGE */}
      <section className="mx-auto max-w-7xl px-4 py-18 sm:px-6 lg:px-8">
        <SectionTitle
          eyebrow="The challenge"
          title="The Challenge Farmers Face"
          copy="Market information may be available, but making the right selling decision requires more than looking at today's price."
        />

        <div className="mt-10 grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-5">
          {questions.map(
            (question, index) => (
              <article
                key={question}
                className="bg-card p-5"
              >
                <span className="text-xs font-bold text-primary">
                  0{index + 1}
                </span>

                <CircleHelp className="mt-5 size-6 text-primary" />

                <p className="mt-3 font-bold leading-snug">
                  {question}
                </p>
              </article>
            ),
          )}
        </div>

        <p className="mt-6 max-w-3xl text-muted-foreground">
          The real challenge is turning scattered market information into a clear and actionable selling decision.
        </p>
      </section>

      {/* SOLUTION */}
      <section className="border-y border-border bg-primary-soft">
        <div className="mx-auto max-w-7xl px-4 py-18 sm:px-6 lg:px-8">
          <SectionTitle
            eyebrow="The KisanMitra approach"
            title="One Platform. Smarter Selling Decisions."
            copy="We bring market prices, buyer demand, crop requirements, location, logistics and historical trends together to help farmers compare selling opportunities."
          />

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {solution.map(
              ([Icon, title, copy]) => (
                <article
                  key={title}
                  className="border-t-4 border-primary bg-card p-6 shadow-sm"
                >
                  <Icon className="size-7 text-primary" />

                  <h3 className="mt-8 text-xl font-extrabold uppercase">
                    {title}
                  </h3>

                  <p className="mt-3 text-sm leading-6 text-muted-foreground">
                    {copy}
                  </p>
                </article>
              ),
            )}
          </div>
        </div>
      </section>

      {/* SELLING DEMO */}
      <section
        id="selling-demo"
        className="mx-auto max-w-7xl scroll-mt-24 px-4 py-18 sm:px-6 lg:px-8"
      >
        <div className="grid items-start gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <SectionTitle
              eyebrow="Market analysis"
              title="Find Your Best Selling Option"
              copy="Enter your produce details to compare suitable selling opportunities."
            />
          </div>

          <div className="rounded-lg border border-border bg-card p-5 shadow-md sm:p-7">
            <form
              className="grid gap-4 sm:grid-cols-2"
              onSubmit={async (event) => {
                event.preventDefault();

                const formData = new FormData(
                  event.currentTarget,
                );

                const crop = String(
                  formData.get("crop") ?? "Tomato",
                ).trim();

                const quantity = Number(
                  formData.get("quantity") ?? 0,
                );

                const quality = String(
                  formData.get("quality") ?? "Grade A",
                );

                const location = String(
                  formData.get("location") ?? "Ghaziabad",
                ).trim();

                if (!quantity || quantity <= 0) {
                  setAnalysisError(
                    "Please enter a valid quantity.",
                  );

                  setAnalyzed(true);
                  setRecommendation(null);
                  setComparisonRows([]);

                  return;
                }

                setAnalysisLoading(true);
                setAnalysisError("");
                setAnalyzed(true);

                // Dynamically calculate selling options using the Live Market Intelligence engine
                const analysis = calculateMandiSellingOptions({
                  crop,
                  quantityKg: quantity,
                  quality,
                  location,
                });

                if (!analysis.bestOption) {
                  setAnalysisError(
                    "Best market option calculate nahi ho paaya. Please try again.",
                  );

                  setAnalysisLoading(false);
                  return;
                }

                setRecommendation(analysis.bestOption);
                setComparisonRows(analysis.allOptions);
                setAnalysisLoading(false);

                setTimeout(
                  () =>
                    document
                      .getElementById(
                        "recommendation",
                      )
                      ?.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                      }),
                  50,
                );
              }}
            >
              {/* CROP DROPDOWN */}
              <SelectField
                label="Crop"
                name="crop"
                defaultValue="Tomato"
              >
                {CROP_OPTIONS.map(
                  (cropOption) => (
                    <option
                      key={cropOption}
                      value={cropOption}
                    >
                      {cropOption}
                    </option>
                  ),
                )}
              </SelectField>

              <Field
                label="Quantity (kg)"
                name="quantity"
                type="number"
                defaultValue="500"
                min="1"
              />

              <SelectField
                label="Quality"
                name="quality"
                defaultValue="Grade A"
              >
                <option>
                  Grade A
                </option>

                <option>
                  Grade B
                </option>

                <option>
                  FAQ
                </option>
              </SelectField>

              <Field
                label="Location"
                name="location"
                defaultValue="Ghaziabad"
              />

              <Button
                type="submit"
                disabled={analysisLoading}
                className="sm:col-span-2"
              >
                {analysisLoading
                  ? "Analyzing..."
                  : "Analyze Selling Options"}

                {!analysisLoading && (
                  <ArrowRight className="size-4" />
                )}
              </Button>
            </form>
          </div>
        </div>

        {analyzed && (
          <div
            id="recommendation"
            className="mt-10"
          >
            {analysisError ? (
              <div className="rounded-lg border border-border bg-card p-6">
                <p className="font-bold text-destructive">
                  {analysisError}
                </p>

                <p className="mt-2 text-sm text-muted-foreground">
                  Try another crop or check the latest available market data.
                </p>
              </div>
            ) : recommendation ? (
              <>
                {userRole === "Farmer" && (
                  <div className="mb-4 flex justify-end">
                    <Button
                      onClick={() =>
                        setLotOpen(true)
                      }
                      className="min-h-11"
                    >
                      Create Digital Lot

                      <ArrowRight className="size-4" />
                    </Button>
                  </div>
                )}

                <RecommendationCard
                  marketName={
                    recommendation.marketName
                  }

                  location={
                    recommendation.location
                  }

                  distance={
                    recommendation.distance
                  }

                  quantity={
                    recommendation.quantity
                  }

                  price={
                    recommendation.price
                  }

                  grossValue={
                    recommendation.grossValue
                  }

                  transportCost={
                    recommendation.transportCost
                  }

                  netRealisation={
                    recommendation.netRealisation
                  }

                  demandLevel={
                    recommendation.demandLevel
                  }

                  qualityGrade={
                    recommendation.qualityGrade
                  }

                  onCreateLot={() => {
                    if (
                      userRole ===
                      "Farmer"
                    ) {
                      setLotOpen(true);

                      return;
                    }

                    navigate({
                      to: "/login",
                    });
                  }}

                  onViewBuyer={() =>
                    setBuyerOpen(true)
                  }

                  onCompare={() =>
                    document
                      .getElementById(
                        "option-comparison",
                      )
                      ?.scrollIntoView({
                        behavior: "smooth",
                      })
                  }
                />

                <div
                  id="option-comparison"
                  className="mt-5 scroll-mt-24 overflow-x-auto rounded-lg border border-border"
                >
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead className="bg-muted">
                      <tr>
                        <th className="p-4">
                          Option
                        </th>

                        <th className="p-4">
                          Price/kg
                        </th>

                        <th className="p-4">
                          Transport
                        </th>

                        <th className="p-4">
                          Estimated net
                        </th>

                        <th className="p-4">
                          Result
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {comparisonRows.map(
                        (
                          row,
                          index,
                        ) => (
                          <tr
                            key={row.id}
                            className="border-t border-border"
                          >
                            <td className="p-4 font-bold">
                              {
                                row.marketName
                              }

                              <span className="ml-2 text-xs font-normal text-muted-foreground">
                                {
                                  row.location
                                }
                              </span>
                            </td>

                            <td className="p-4">
                              ₹
                              {row.price.toFixed(
                                2,
                              )}
                            </td>

                            <td className="p-4">
                              ₹
                              {row.transportCost.toLocaleString(
                                "en-IN",
                              )}
                            </td>

                            <td className="p-4 font-bold text-primary">
                              ₹
                              {row.netRealisation.toLocaleString(
                                "en-IN",
                              )}
                            </td>

                            <td className="p-4">
                              {index ===
                              0 ? (
                                <BadgeSuccess />
                              ) : (
                                <span className="text-muted-foreground">
                                  {
                                    row.demandLevel
                                  }{" "}
                                  demand
                                </span>
                              )}
                            </td>
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                </div>

                <p className="mt-3 text-sm text-muted-foreground">
                  KisanMitra compares the available market price with estimated transportation cost to calculate net realisation.
                </p>
              </>
            ) : null}
          </div>
        )}
      </section>

      {/* FEATURES */}
      <section className="border-y border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-18 sm:px-6 lg:px-8">
          <SectionTitle
            title="Everything You Need for a Smarter Sale"
            align="center"
          />

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(
              ([Icon, title], index) => (
                <article
                  key={title}
                  className="rounded-lg border border-border p-5"
                >
                  <Icon className="size-6 text-primary" />

                  <h3 className="mt-5 font-bold">
                    {title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {featureCopy[index]}
                  </p>
                </article>
              ),
            )}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-18 sm:px-6 lg:px-8">
        <div className="grid gap-8 rounded-lg bg-primary-strong p-7 text-primary-foreground md:grid-cols-[1fr_auto] md:items-center sm:p-10">
          <div>
            <h2 className="text-3xl font-extrabold">
              Ready to compare your selling options?
            </h2>

            <p className="mt-2 text-primary-foreground/75">
              Compare available selling options using your produce details and current market data.
            </p>
          </div>

          <Button
            onClick={scrollToDemo}
            className="bg-accent text-accent-foreground hover:brightness-95"
          >
            Start analysis
          </Button>
        </div>
      </section>

      {/* BUYER MODAL */}
      <Modal
        open={buyerOpen}
        onClose={() =>
          setBuyerOpen(false)
        }
        title="Sample Buyer Details"
      >
        <p className="text-lg font-bold">
          FreshHarvest Foods
        </p>

        <p className="mt-2 text-sm text-muted-foreground">
          Delhi NCR · Buyer information available in the marketplace.
        </p>

        <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-muted-foreground">
              Required quantity
            </dt>

            <dd className="font-bold">
              300–1,000 kg
            </dd>
          </div>

          <div>
            <dt className="text-muted-foreground">
              Payment
            </dt>

            <dd className="font-bold">
              2–3 days
            </dd>
          </div>
        </dl>
      </Modal>

      {/* LOT MODAL */}
      <Modal
        open={lotOpen}
        onClose={() =>
          setLotOpen(false)
        }
        title="Create a Digital Lot"
      >
        <LotForm />
      </Modal>

      {loginPromptOpen &&
        !userRole && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/35 px-4 py-6 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-prompt-title"
          >
            <div className="relative w-full max-w-md rounded-2xl border border-white/20 bg-white/10 p-6 shadow-2xl backdrop-blur-2xl sm:p-8">
              <button
                type="button"
                onClick={() => {
                  setLoginPromptOpen(
                    false,
                  );

                  setLoginError("");

                  setHeroAnimationStarted(
                    true,
                  );
                }}
                className="absolute right-4 top-4 grid size-9 place-items-center rounded-full border border-border text-lg font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground"
                aria-label="Close login popup"
              >
                ×
              </button>

              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
                <LockKeyhole className="size-7" />
              </div>

              <div className="mt-5 text-center">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                  KisanMitra AI
                </p>

                <h2
                  id="login-prompt-title"
                  className="mt-2 text-2xl font-extrabold"
                >
                  Login to KisanMitra AI
                </h2>

                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Login to access your Farmer, Buyer or FPO workspace.
                </p>
              </div>

              <form
                className="mt-6 grid gap-4"
                onSubmit={
                  handleHomeLogin
                }
              >
                <Field
                  label="Email"
                  type="email"
                  value={loginEmail}
                  onChange={(event) =>
                    setLoginEmail(
                      event.target.value,
                    )
                  }
                  required
                />

                <Field
                  label="Password"
                  type="password"
                  value={loginPassword}
                  onChange={(event) =>
                    setLoginPassword(
                      event.target.value,
                    )
                  }
                  required
                />

                {loginError && (
                  <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm font-medium text-destructive">
                    {loginError}
                  </p>
                )}

                <Button
                  type="submit"
                  disabled={loginLoading}
                  className="min-h-11 w-full"
                >
                  {loginLoading
                    ? "Signing in..."
                    : "Login"}

                  {!loginLoading && (
                    <LogIn className="size-4" />
                  )}
                </Button>
              </form>

              <div className="mt-5 text-center text-sm text-muted-foreground">
                New to KisanMitra AI?

                <Link
                  to="/register"
                  className="ml-1 font-bold text-primary hover:underline"
                  onClick={() => {
                    setLoginPromptOpen(
                      false,
                    );

                    setHeroAnimationStarted(
                      true,
                    );
                  }}
                >
                  Create Account
                </Link>
              </div>
            </div>
          </div>
        )}
    </PublicLayout>
  );
}

function BadgeSuccess() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-1 text-xs font-bold text-primary-strong">
      <Check className="size-3" />
      Best net
    </span>
  );
}