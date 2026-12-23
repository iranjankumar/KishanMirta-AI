import { Sprout } from "lucide-react";

export function Brand({ compact = false }: { compact?: boolean }) {
  return <span className="inline-flex min-w-0 items-center gap-2.5"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground"><Sprout className="size-5" /></span><span className="min-w-0 leading-none"><strong className="block truncate text-base font-extrabold">KisanMitra <span className="text-primary">AI</span></strong>{!compact && <span className="mt-1 block truncate text-[10px] font-semibold uppercase text-muted-foreground">Smart selling decisions</span>}</span></span>;
}