import { X } from "lucide-react";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { useEffect } from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";

export function Button({ variant = "primary", className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button className={cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50", variant === "primary" && "bg-primary text-primary-foreground hover:bg-primary-strong", variant === "secondary" && "border border-primary/30 bg-background text-primary hover:bg-primary-soft", variant === "quiet" && "text-foreground hover:bg-muted", variant === "danger" && "bg-destructive text-destructive-foreground hover:opacity-90", className)} {...props} />;
}

export function Field({ label, hint, error, className, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  return <label className="block text-sm font-semibold text-foreground">{label}<input className={cn("mt-2 h-12 w-full rounded-lg border border-input bg-background px-3 font-normal text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15", error && "border-destructive", className)} {...props} />{error ? <span className="mt-1 block text-xs text-destructive">{error}</span> : hint ? <span className="mt-1 block text-xs font-normal text-muted-foreground">{hint}</span> : null}</label>;
}

export function SelectField({ label, children, className, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; children: ReactNode }) {
  return <label className="block text-sm font-semibold text-foreground">{label}<select className={cn("mt-2 h-12 w-full rounded-lg border border-input bg-background px-3 font-normal text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15", className)} {...props}>{children}</select></label>;
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "success" | "warning" }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold", tone === "success" && "bg-primary-soft text-primary-strong", tone === "warning" && "bg-warning-soft text-warning-foreground", tone === "neutral" && "bg-muted text-muted-foreground")}>{children}</span>;
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open, onClose]);
  if (!open) return null;
  return <div className="fixed inset-0 z-50 grid place-items-end bg-overlay p-0 sm:place-items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div className="max-h-[92vh] w-full overflow-y-auto rounded-t-xl border border-border bg-background shadow-xl sm:max-w-xl sm:rounded-xl"><header className="sticky top-0 grid grid-cols-[minmax(0,1fr)_auto] items-center border-b border-border bg-background px-5 py-4"><h2 id="dialog-title" className="truncate text-lg font-bold">{title}</h2><Button variant="quiet" className="size-10 shrink-0 px-0" onClick={onClose} aria-label="Close dialog"><X className="size-5" /></Button></header><div className="p-5">{children}</div></div></div>;
}