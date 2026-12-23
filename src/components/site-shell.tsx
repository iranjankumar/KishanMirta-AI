import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Facebook,
  Instagram,
  Linkedin,
  LogIn,
  LogOut,
  Menu,
  X,
  Youtube,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Brand } from "./brand";
import { Button } from "./ui";
import { supabase } from "@/lib/supabase";

const links = [
  ["/", "Home"],
  ["/how-it-works", "How It Works"],
  ["/market-intelligence", "Market Intelligence"],
  ["/find-buyers", "Find Buyers"],
  ["/calculator", "Calculator"],
  ["/about", "About"],
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [dashboardPath, setDashboardPath] = useState("/login");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;

    const loadUserRole = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!mounted) return;

      if (!user) {
        setIsLoggedIn(false);
        setDashboardPath("/login");
        setAuthLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("user_type")
        .eq("id", user.id)
        .maybeSingle();

      if (!mounted) return;

      setIsLoggedIn(true);

      if (profile?.user_type === "Farmer") {
        setDashboardPath("/dashboard/farmer");
      } else if (profile?.user_type === "Buyer") {
        setDashboardPath("/dashboard/buyer");
      } else if (profile?.user_type === "FPO") {
        setDashboardPath("/dashboard/fpo");
      } else {
        setDashboardPath("/login");
      }

      setAuthLoading(false);
    };

    loadUserRole();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadUserRole();
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [pathname]);

  const handleDashboardClick = () => {
    setOpen(false);
    navigate({ to: dashboardPath });
  };

  const handleLogout = async () => {
    setOpen(false);
    await supabase.auth.signOut();
    setIsLoggedIn(false);
    setDashboardPath("/login");
    navigate({ to: "/" });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto grid h-18 max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-6 lg:flex lg:px-8">
        <Link to="/" className="min-w-0">
          <Brand />
        </Link>

        <nav
          className="ml-auto hidden items-center gap-1 lg:flex"
          aria-label="Main navigation"
        >
          {links.map(([to, label]) => (
            <Link
              key={to}
              to={to}
              className={`rounded-md px-3 py-2 text-sm font-semibold transition hover:bg-muted ${
                pathname === to
                  ? "text-primary"
                  : "text-muted-foreground"
              }`}
            >
              {label}
            </Link>
          ))}

          <button
            type="button"
            onClick={handleDashboardClick}
            className={`rounded-md px-3 py-2 text-sm font-semibold transition hover:bg-muted ${
              pathname.startsWith("/dashboard")
                ? "text-primary"
                : "text-muted-foreground"
            }`}
          >
            Dashboard
          </button>
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {!authLoading &&
            (isLoggedIn ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted"
              >
                <LogOut className="size-4" />
                Logout
              </button>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted"
              >
                <LogIn className="size-4" />
                Login
              </Link>
            ))}
        </div>

        <Button
          variant="quiet"
          className="size-11 px-0 lg:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X /> : <Menu />}
        </Button>
      </div>

      {open && (
        <nav
          className="border-t border-border bg-background p-4 lg:hidden"
          aria-label="Mobile navigation"
        >
          <div className="grid gap-1">
            {links.map(([to, label]) => (
              <Link
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-3 text-base font-semibold hover:bg-muted"
              >
                {label}
              </Link>
            ))}

            <button
              type="button"
              onClick={handleDashboardClick}
              className="rounded-lg px-3 py-3 text-left text-base font-semibold hover:bg-muted"
            >
              Dashboard
            </button>

            {!authLoading &&
              (isLoggedIn ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-3 text-left text-base font-semibold hover:bg-muted"
                >
                  <LogOut className="size-4" />
                  Logout
                </button>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-3 font-semibold hover:bg-muted"
                >
                  <LogIn className="size-4" />
                  Login
                </Link>
              ))}
          </div>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-primary-strong text-primary-foreground">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <Brand />

          <p className="mt-4 max-w-sm text-sm leading-6 text-primary-foreground/75">
            From Market Information to Smart Selling Decisions.
          </p>

          <p className="mt-3 max-w-sm text-xs leading-5 text-primary-foreground/60">
            Designed for farmers, FPOs and agricultural market participants.
          </p>

          <div className="mt-6 flex items-center gap-3">
            <a
              href="#"
              aria-label="Facebook"
              className="inline-flex size-9 items-center justify-center rounded-full border border-primary-foreground/20 text-primary-foreground/75 transition hover:bg-primary-foreground/10 hover:text-primary-foreground"
            >
              <Facebook className="size-4" />
            </a>

            <a
              href="#"
              aria-label="Instagram"
              className="inline-flex size-9 items-center justify-center rounded-full border border-primary-foreground/20 text-primary-foreground/75 transition hover:bg-primary-foreground/10 hover:text-primary-foreground"
            >
              <Instagram className="size-4" />
            </a>

            <a
              href="#"
              aria-label="LinkedIn"
              className="inline-flex size-9 items-center justify-center rounded-full border border-primary-foreground/20 text-primary-foreground/75 transition hover:bg-primary-foreground/10 hover:text-primary-foreground"
            >
              <Linkedin className="size-4" />
            </a>

            <a
              href="#"
              aria-label="YouTube"
              className="inline-flex size-9 items-center justify-center rounded-full border border-primary-foreground/20 text-primary-foreground/75 transition hover:bg-primary-foreground/10 hover:text-primary-foreground"
            >
              <Youtube className="size-4" />
            </a>
          </div>
        </div>

        <div>
          <h2 className="text-sm font-bold">Platform</h2>

          <div className="mt-4 grid gap-3 text-sm text-primary-foreground/75">
            <Link
              to="/how-it-works"
              className="transition hover:text-primary-foreground"
            >
              How It Works
            </Link>

            <Link
              to="/market-intelligence"
              className="transition hover:text-primary-foreground"
            >
              Market Intelligence
            </Link>

            <Link
              to="/find-buyers"
              className="transition hover:text-primary-foreground"
            >
              Find Buyers
            </Link>

            <Link
              to="/calculator"
              className="transition hover:text-primary-foreground"
            >
              Calculator
            </Link>
          </div>
        </div>

        <div>
          <h2 className="text-sm font-bold">Company</h2>

          <div className="mt-4 grid gap-3 text-sm text-primary-foreground/75">
            <Link
              to="/about"
              className="transition hover:text-primary-foreground"
            >
              About
            </Link>

            <Link
              to="/contact"
              className="transition hover:text-primary-foreground"
            >
              Contact
            </Link>

            <Link
              to="/privacy-policy"
              className="transition hover:text-primary-foreground"
            >
              Privacy Policy
            </Link>

            <Link
              to="/terms-of-use"
              className="transition hover:text-primary-foreground"
            >
              Terms of Use
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-primary-foreground/15">
        <div className="mx-auto flex max-w-7xl items-center justify-center px-4 py-4 text-center text-xs text-primary-foreground/60 sm:px-6 lg:px-8">
          © 2026 KisanMitra AI
        </div>
      </div>
    </footer>
  );
}

export function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </>
  );
}
