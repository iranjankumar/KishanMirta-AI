import { createFileRoute } from "@tanstack/react-router";
import { CircleDollarSign, Package, ShoppingBag, Users } from "lucide-react";
import { DashboardSection, DashboardShell } from "@/components/dashboard";
import { LotForm } from "@/components/lot-form";
import { MetricCard } from "@/components/market-components";
import { routeMeta } from "@/components/page-frame";
export const Route=createFileRoute("/dashboard/fpo")({head:()=>routeMeta("FPO Dashboard","View aggregated produce, active lots and buyer demand in the FPO demonstration workspace."),component:FpoDashboard});
function FpoDashboard(){return <DashboardShell role="FPO"><DashboardSection title="Collective Overview"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><MetricCard label="Aggregated Produce" value="8 crops" note="Across 42 farmers" icon={<Users/>}/><MetricCard label="Total Quantity" value="34,500 kg" note="Prototype data" icon={<Package/>}/><MetricCard label="Active Lots" value="12" note="4 have offers" icon={<ShoppingBag/>}/><MetricCard label="Expected Value" value="₹9.2 lakh" note="Illustrative estimate" icon={<CircleDollarSign/>}/></div></DashboardSection><DashboardSection title="Create Bulk Lot"><div className="max-w-3xl rounded-lg border border-border bg-card p-6"><LotForm/></div></DashboardSection></DashboardShell>}