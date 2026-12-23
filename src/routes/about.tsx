import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  Handshake,
  MapPinned,
  Sprout,
  TrendingUp,
  Truck,
} from "lucide-react";
import { PageFrame, routeMeta } from "@/components/page-frame";

export const Route = createFileRoute("/about")({
  head: () =>
    routeMeta(
      "About",
      "See how KisanMitra AI connects farmers, markets and buyers."
    ),
  component: About,
});

function About() {
  return (
    <PageFrame
      eyebrow="About KisanMitra AI"
      title="From Farm to Better Market Decisions"
      description="One simple digital flow connecting farmers, market information and buyers."
    >
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {/* Main Flow */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-10">
          <div className="text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">
              How KisanMitra Works
            </p>

            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
              One Flow. Multiple Opportunities.
            </h2>
          </div>

          <div className="mt-12 flex flex-col items-center justify-center gap-4 md:flex-row md:gap-2">
            {/* Farmer */}
            <FlowCard
              icon={Sprout}
              number="01"
              title="Farmer"
              text="Crop & quantity"
            />

            <FlowArrow />

            {/* Market */}
            <FlowCard
              icon={BarChart3}
              number="02"
              title="Market Data"
              text="Price & demand"
            />

            <FlowArrow />

            {/* KisanMitra AI */}
            <FlowCard
              icon={Sprout}
              number="03"
              title="KisanMitra AI"
              text="Compare options"
              highlight
            />

            <FlowArrow />

            {/* Opportunities */}
            <FlowCard
              icon={Handshake}
              number="04"
              title="Opportunities"
              text="Markets & buyers"
            />

            <FlowArrow />

            {/* Decision */}
            <FlowCard
              icon={TrendingUp}
              number="05"
              title="Decision"
              text="Better-informed choice"
            />
          </div>
        </div>

        {/* Platform Features */}
        <div className="mt-10">
          <div className="grid gap-5 md:grid-cols-3">
            <MiniCard
              icon={MapPinned}
              title="Compare Markets"
              text="Price, distance & transport"
            />

            <MiniCard
              icon={Handshake}
              title="Find Buyers"
              text="Crop, quantity & quality"
            />

            <MiniCard
              icon={Truck}
              title="Understand Realisation"
              text="Look beyond selling price"
            />
          </div>
        </div>

        {/* Vision */}
        <div className="mt-10 rounded-2xl border-l-4 border-accent bg-secondary p-6 text-center sm:p-8">
          <h2 className="text-xl font-bold sm:text-2xl">
            Making agricultural market information easier to use.
          </h2>

          <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            KisanMitra AI brings relevant information together so farmers can
            explore their selling options with greater clarity.
          </p>
        </div>
      </section>
    </PageFrame>
  );
}

function FlowCard({
  icon: Icon,
  number,
  title,
  text,
  highlight = false,
}: {
  icon: typeof Sprout;
  number: string;
  title: string;
  text: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`w-full rounded-xl border p-5 text-center transition-shadow hover:shadow-md md:w-44 ${
        highlight
          ? "border-primary bg-primary/5 shadow-sm"
          : "border-border bg-background"
      }`}
    >
      <div
        className={`mx-auto flex size-12 items-center justify-center rounded-full ${
          highlight ? "bg-primary" : "bg-secondary"
        }`}
      >
        <Icon
          className={`size-6 ${
            highlight ? "text-primary-foreground" : "text-primary"
          }`}
        />
      </div>

      <p className="mt-3 text-xs font-semibold text-muted-foreground">
        {number}
      </p>

      <h3 className="mt-1 font-bold">{title}</h3>

      <p className="mt-1 text-xs text-muted-foreground">{text}</p>
    </div>
  );
}

function FlowArrow() {
  return (
    <div className="flex items-center justify-center text-primary md:px-1">
      <ArrowRight className="hidden size-5 md:block" />
      <div className="h-5 w-px bg-border md:hidden" />
    </div>
  );
}

function MiniCard({
  icon: Icon,
  title,
  text,
}: {
  icon: typeof MapPinned;
  title: string;
  text: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-5">
      <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-secondary">
        <Icon className="size-5 text-primary" />
      </div>

      <div>
        <h3 className="font-bold">{title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}