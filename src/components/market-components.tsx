import { Link } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  MapPin,
  Minus,
  Radio,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { Buyer, MarketOption } from "@/types/market";
import { formatCurrency } from "@/utils/calculations";
import { Badge, Button } from "./ui";

export function DemoLabel({
  children = "Demo data",
}: {
  children?: React.ReactNode;
}) {
  return <Badge tone="warning">{children}</Badge>;
}

export function SectionTitle({
  eyebrow,
  title,
  copy,
  align = "left",
}: {
  eyebrow?: string;
  title: string;
  copy?: string;
  align?: "left" | "center";
}) {
  return (
    <div
      className={
        align === "center"
          ? "mx-auto max-w-2xl text-center"
          : "max-w-2xl"
      }
    >
      {eyebrow && (
        <p className="mb-2 text-xs font-bold uppercase text-primary">
          {eyebrow}
        </p>
      )}

      <h2 className="text-3xl font-extrabold leading-tight text-foreground sm:text-4xl">
        {title}
      </h2>

      {copy && (
        <p className="mt-3 leading-7 text-muted-foreground">
          {copy}
        </p>
      )}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  note,
  icon,
}: {
  label: string;
  value: string;
  note: string;
  icon?: React.ReactNode;
}) {
  return (
    <article className="rounded-lg border border-border bg-card p-5 shadow-sm">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-muted-foreground">
            {label}
          </p>

          <p className="mt-2 truncate text-2xl font-extrabold">
            {value}
          </p>
        </div>

        {icon && (
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
            {icon}
          </span>
        )}
      </div>

      <p className="mt-2 text-xs text-muted-foreground">
        {note}
      </p>
    </article>
  );
}

export function PriceChart({
  data,
  type = "line",
  dataKey = "price",
  height = 260,
}: {
  data: Record<string, string | number>[];
  type?: "line" | "bar";
  dataKey?: string;
  height?: number;
}) {
  return (
    <div
      style={{ height }}
      className="w-full"
      aria-label="Market price chart"
    >
      <ResponsiveContainer width="100%" height="100%">
        {type === "line" ? (
          <LineChart
            data={data}
            margin={{
              top: 10,
              right: 10,
              left: -20,
              bottom: 0,
            }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="var(--border)"
            />

            <XAxis
              dataKey="day"
              tick={{ fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />

            <YAxis
              tick={{ fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />

            <Tooltip
              formatter={(value) => [
                `₹${value}`,
                "Price/kg",
              ]}
            />

            <Line
              type="monotone"
              dataKey={dataKey}
              stroke="var(--primary)"
              strokeWidth={3}
              dot={{
                r: 3,
                fill: "var(--primary)",
              }}
            />
          </LineChart>
        ) : (
          <BarChart
            data={data}
            margin={{
              top: 10,
              right: 10,
              left: -20,
              bottom: 0,
            }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="var(--border)"
            />

            <XAxis
              dataKey="day"
              tick={{ fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />

            <YAxis
              tick={{ fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />

            <Tooltip />

            <Bar
              dataKey={dataKey}
              fill="var(--primary)"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

export function MarketCard({
  market,
  quantity = 500,
}: {
  market: MarketOption;
  quantity?: number;
}) {
  const net =
    market.price * quantity -
    market.transportCost;

  return (
    <article className="rounded-lg border border-border bg-card p-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-bold">
            {market.name}
          </h3>

          <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-4" />
            {market.location} · {market.distance} km
          </p>
        </div>

        <span
          className={
            market.trend === "up"
              ? "text-primary"
              : market.trend === "down"
                ? "text-destructive"
                : "text-muted-foreground"
          }
        >
          {market.trend === "up" ? (
            <ArrowUpRight />
          ) : market.trend === "down" ? (
            <ArrowDownRight />
          ) : (
            <Minus />
          )}
        </span>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-muted-foreground">
            Price
          </dt>

          <dd className="font-bold">
            ₹{market.price}/kg
          </dd>
        </div>

        <div>
          <dt className="text-muted-foreground">
            Expected earnings
          </dt>

          <dd className="font-bold text-primary">
            {formatCurrency(net)}
          </dd>
        </div>
      </dl>
    </article>
  );
}

export function BuyerCard({
  buyer,
  onView,
  onCompare,
  onCreateLot,
}: {
  buyer: Buyer;
  onView: () => void;
  onCompare: () => void;
  onCreateLot: () => void;
}) {
  return (
    <article className="rounded-lg border border-border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-2">
            <h3 className="truncate text-lg font-bold">
              {buyer.name}
            </h3>

            {buyer.verified && (
              <ShieldCheck
                className="size-5 shrink-0 text-primary"
                aria-label="Verified"
              />
            )}
          </div>

          <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-4" />
            {buyer.location} · {buyer.distance} km
          </p>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <div>
          <dt className="text-muted-foreground">
            Needs
          </dt>

          <dd className="font-semibold">
            {buyer.quantity} kg {buyer.crop}
          </dd>
        </div>

        <div>
          <dt className="text-muted-foreground">
            Quality
          </dt>

          <dd className="font-semibold">
            {buyer.quality}
          </dd>
        </div>

        <div>
          <dt className="text-muted-foreground">
            Offered price
          </dt>

          <dd className="font-bold text-primary">
            ₹{buyer.price}/kg
          </dd>
        </div>

        <div>
          <dt className="text-muted-foreground">
            Payment
          </dt>

          <dd className="font-semibold">
            {buyer.paymentTerms}
          </dd>
        </div>
      </dl>

      <div className="mt-5 grid grid-cols-3 gap-2">
        <Button
          variant="secondary"
          className="px-2"
          onClick={onView}
        >
          View
        </Button>

        <Button
          variant="secondary"
          className="px-2"
          onClick={onCompare}
        >
          Compare
        </Button>

        <Button
          className="px-2"
          onClick={onCreateLot}
        >
          Create Lot
        </Button>
      </div>
    </article>
  );
}

export function RecommendationCard({
  marketName,
  location,
  distance,
  quantity,
  price,
  grossValue,
  transportCost,
  netRealisation,
  demandLevel,
  qualityGrade,
  onCreateLot,
  onViewBuyer,
  onCompare,
}: {
  marketName: string;
  location: string;
  distance: number;
  quantity: number;
  price: number;
  grossValue: number;
  transportCost: number;
  netRealisation: number;
  demandLevel: string;
  qualityGrade: string;
  onCreateLot: () => void;
  onViewBuyer?: () => void;
  onCompare?: () => void;
}) {
  return (
    <section className="animate-fade-in overflow-hidden rounded-lg border border-primary/30 bg-card shadow-lg">
      <div className="border-l-4 border-primary p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="success">
            <Sparkles className="mr-1 size-3.5" />
            AI Selling Recommendation
          </Badge>

          <Badge tone="success">
            <Radio className="mr-1 size-3 animate-pulse text-emerald-600 dark:text-emerald-400" />
            Live Market Intelligence Feed
          </Badge>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="text-sm font-semibold text-muted-foreground">
              Best selling option
            </p>

            <h3 className="mt-1 text-2xl font-extrabold sm:text-3xl">
              {marketName}
            </h3>

            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="size-4" />
              {location} · {distance} km · {quantity} kg ·{" "}
              {qualityGrade}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  Quoted price
                </p>

                <p className="font-bold">
                  ₹{price.toFixed(2)}/kg
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Gross value
                </p>

                <p className="font-bold">
                  ₹{grossValue.toLocaleString("en-IN")}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Transport
                </p>

                <p className="font-bold">
                  ₹{transportCost.toLocaleString("en-IN")}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Demand
                </p>

                <p className="font-bold">
                  {demandLevel}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-primary-soft p-5">
            <p className="text-sm font-semibold text-primary-strong">
              Estimated Net Realisation
            </p>

            <p className="mt-1 text-3xl font-extrabold text-primary-strong">
              ₹{netRealisation.toLocaleString("en-IN")}
            </p>

            <p className="mt-1 text-sm text-primary-strong">
              Price × quantity − transport cost
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-border pt-5">
          <p className="font-bold">
            Recommendation factors
          </p>

          <p className="mt-1 text-sm text-muted-foreground">
            Price · Distance · Transport cost · Buyer demand ·
            Quality match
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {onViewBuyer && (
              <Button
                variant="secondary"
                onClick={onViewBuyer}
              >
                View Buyer Details
              </Button>
            )}

            {onCompare && (
              <Button
                variant="secondary"
                onClick={onCompare}
              >
                Compare All Options
              </Button>
            )}

            <Button onClick={onCreateLot}>
              <CheckCircle2 className="size-4" />
              Create Digital Lot
            </Button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3 text-xs text-muted-foreground">
          <p className="flex items-center gap-1.5">
            <Truck className="size-4 text-primary" />
            Connected directly to Live Market Intelligence benchmarks & real-time APMC mandi models.
          </p>

          <Link
            to="/market-intelligence"
            className="inline-flex items-center gap-1 font-bold text-primary hover:underline"
          >
            Open Live Ticker & Charts
            <ArrowRight className="size-3" />
          </Link>
        </div>
      </div>
    </section>
  );
}