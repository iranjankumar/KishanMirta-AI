import { Link } from "@tanstack/react-router";
import { ArrowLeft, Bell, Sprout } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Brand } from "./brand";
import { DemoLabel } from "./market-components";
import { supabase } from "@/lib/supabase";

export function DashboardShell({
  role,
  children,
}: {
  role: string;
  children: ReactNode;
}) {
  const [user, setUser] = useState({
    name: "Farmer",
    location: "Your Location",
  });

  useEffect(() => {
    async function loadProfile() {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();

      if (!authUser) {
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("name, location")
        .eq("id", authUser.id)
        .single();

      if (error) {
        console.error("Profile fetch error:", error);
        return;
      }

      setUser({
        name: data?.name || "Farmer",
        location: data?.location || "Your Location",
      });
    }

    loadProfile();
  }, []);

  return (
    <div className="min-h-screen bg-muted">
      <header className="border-b border-border bg-card">
        <div className="mx-auto grid h-18 max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="min-w-0">
            <Brand compact />
          </Link>

          <div className="flex items-center gap-2">
            <DemoLabel>Prototype dashboard</DemoLabel>

            <button
              className="grid size-10 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
              aria-label="Notifications"
            >
              <Bell className="size-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
          <div>
            <p className="text-xs font-bold uppercase text-primary">
              {role} workspace
            </p>

            <h1 className="mt-2 text-3xl font-extrabold">
              Welcome, {user.name}
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              {user.location}
            </p>
          </div>

          <Link
            to="/"
            className="hidden items-center gap-2 text-sm font-bold text-primary sm:flex"
          >
            <ArrowLeft className="size-4" />
            Public site
          </Link>
        </div>

        {children}
      </main>
    </div>
  );
}

export function DashboardSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-8">
      <div className="flex items-center gap-2">
        <Sprout className="size-5 text-primary" />
        <h2 className="text-xl font-extrabold">{title}</h2>
      </div>

      <div className="mt-4">{children}</div>
    </section>
  );
}