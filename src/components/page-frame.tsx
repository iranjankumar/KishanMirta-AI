import type { ReactNode } from "react";
import { DemoLabel } from "./market-components";
import { PublicLayout } from "./site-shell";

export function PageFrame({ eyebrow, title, description, demo = false, children }: { eyebrow: string; title: string; description: string; demo?: boolean; children: ReactNode }) {
  return <PublicLayout><header className="border-b border-border bg-primary-soft"><div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"><div className="flex flex-wrap items-center gap-3"><p className="text-xs font-bold uppercase text-primary">{eyebrow}</p>{demo && <DemoLabel />}</div><h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">{title}</h1><p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">{description}</p></div></header>{children}</PublicLayout>;
}

export const routeMeta = (title: string, description: string) => ({ meta: [
  { title: `${title} | KisanMitra AI` }, { name: "description", content: description },
  { property: "og:title", content: `${title} | KisanMitra AI` }, { property: "og:description", content: description },
  { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
] });