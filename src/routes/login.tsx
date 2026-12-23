import {
  createFileRoute,
  Link,
  useNavigate,
} from "@tanstack/react-router";

import {
  ArrowRight,
  LockKeyhole,
} from "lucide-react";

import {
  useState,
  type FormEvent,
} from "react";

import { PublicLayout } from "@/components/site-shell";

import {
  Button,
  Field,
} from "@/components/ui";

import { supabase } from "@/lib/supabase";

export const Route = createFileRoute(
  "/login",
)({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  function validateForm() {
    const cleanEmail =
      email.trim().toLowerCase();

    /*
     * EMAIL
     *
     * Same Gmail format used in
     * the registration/contact forms.
     */
    if (!cleanEmail) {
      return "Email address is required.";
    }

    if (
      !/^[A-Za-z0-9._%+-]+@gmail\.com$/i.test(
        cleanEmail,
      )
    ) {
      return "Please enter a valid Gmail address.";
    }

    /*
     * PASSWORD
     */
    if (!password) {
      return "Password is required.";
    }

    if (password.length < 8) {
      return "Password must contain at least 8 characters.";
    }

    return "";
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError("");

    const validationError =
      validateForm();

    if (validationError) {
      setError(
        validationError,
      );

      return;
    }

    setLoading(true);

    const cleanEmail =
      email.trim().toLowerCase();

    /*
     * Login through Supabase Auth.
     *
     * Password is sent directly to Supabase.
     * We never store the password ourselves.
     */
    const {
      data: authData,
      error: authError,
    } =
      await supabase.auth.signInWithPassword(
        {
          email: cleanEmail,
          password,
        },
      );

    if (
      authError ||
      !authData.user
    ) {
      setError(
        "Invalid email or password. Please check your details and try again.",
      );

      setLoading(false);

      return;
    }

    /*
     * Load the user's role from profiles.
     */
    const {
      data: profile,
      error: profileError,
    } =
      await supabase
        .from("profiles")
        .select(
          "id, name, mobile, email, user_type, location",
        )
        .eq(
          "id",
          authData.user.id,
        )
        .maybeSingle();

    if (
      profileError ||
      !profile
    ) {
      /*
       * Do not leave a partially configured
       * session active.
       */
      await supabase.auth.signOut();

      setError(
        "Your profile could not be found. Please create your account again.",
      );

      setLoading(false);

      return;
    }

    /*
     * Save only non-sensitive profile information.
     *
     * IMPORTANT:
     * Password is NEVER stored here.
     */
    localStorage.setItem(
      "kisanmitra_user",
      JSON.stringify({
        id: profile.id,
        name: profile.name,
        mobile: profile.mobile,
        email: profile.email,
        userType:
          profile.user_type,
        location:
          profile.location,
      }),
    );

    /*
     * Tell the Home page that the
     * login popup has already been handled.
     */
    sessionStorage.setItem(
      "kisanmitra_login_prompt_seen_v2",
      "1",
    );

    /*
     * Role-based dashboard.
     */
    if (
      profile.user_type ===
      "Farmer"
    ) {
      navigate({
        to: "/dashboard/farmer",
      });

      return;
    }

    if (
      profile.user_type ===
      "Buyer"
    ) {
      navigate({
        to: "/dashboard/buyer",
      });

      return;
    }

    if (
      profile.user_type ===
      "FPO"
    ) {
      navigate({
        to: "/dashboard/fpo",
      });

      return;
    }

    /*
     * Unknown role:
     * immediately sign out.
     */
    await supabase.auth.signOut();

    setError(
      "Your account role is not valid. Please contact support.",
    );

    setLoading(false);
  }

  return (
    <PublicLayout>

      <section className="min-h-[calc(100vh-80px)] bg-secondary px-4 py-12 sm:px-6 lg:px-8">

        <div className="mx-auto flex w-full max-w-lg items-center justify-center">

          <div className="w-full rounded-2xl border border-border bg-card p-6 shadow-xl sm:p-8">

            {/* ICON */}

            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">

              <LockKeyhole className="size-7" />

            </div>

            {/* HEADER */}

            <div className="mt-5 text-center">

              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                KisanMitra AI
              </p>

              <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
                Login to continue
              </h1>

              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Login to access your Farmer, Buyer or FPO workspace.
              </p>

            </div>

            {/* LOGIN FORM */}

            <form
              className="mt-8 grid gap-5"
              onSubmit={
                handleSubmit
              }
              noValidate
            >

              {/* EMAIL */}

              <div>

                <Field
                  label="Email Address"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(
                    event,
                  ) =>
                    setEmail(
                      event.target.value,
                    )
                  }
                  placeholder="example@gmail.com"
                  required
                  autoComplete="email"
                  pattern="[A-Za-z0-9._%+-]+@gmail\\.com"
                />

                <p className="mt-1 text-xs text-muted-foreground">
                  Enter the Gmail address used during registration.
                </p>

              </div>

              {/* PASSWORD */}

              <div>

                <Field
                  label="Password"
                  name="password"
                  type="password"
                  value={password}
                  onChange={(
                    event,
                  ) =>
                    setPassword(
                      event.target.value,
                    )
                  }
                  placeholder="Enter your password"
                  required
                  minLength={8}
                  autoComplete="current-password"
                />

                <p className="mt-1 text-xs text-muted-foreground">
                  Password must contain at least 8 characters.
                </p>

              </div>

              {/* ERROR */}

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium leading-5 text-red-700"
                >
                  {error}
                </div>
              )}

              {/* SUBMIT */}

              <Button
                type="submit"
                disabled={loading}
                className="min-h-11 w-full"
              >

                {loading
                  ? "Logging in..."
                  : "Login"}

                {!loading && (
                  <ArrowRight className="size-4" />
                )}

              </Button>

            </form>

            {/* REGISTER */}

            <p className="mt-6 text-center text-sm text-muted-foreground">

              New to KisanMitra AI?

              <Link
                to="/register"
                className="ml-1 font-bold text-primary hover:underline"
              >
                Create an account
              </Link>

            </p>

            {/* SECURITY NOTE */}

            <div className="mt-6 rounded-lg border border-border bg-muted/50 p-4">

              <p className="text-xs leading-5 text-muted-foreground">
                Your password is securely handled by Supabase Authentication and is not stored in your KisanMitra profile or browser storage.
              </p>

            </div>

          </div>

        </div>

      </section>

    </PublicLayout>
  );
}