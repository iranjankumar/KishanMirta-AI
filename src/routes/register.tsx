import {
  createFileRoute,
  Link,
  useNavigate,
} from "@tanstack/react-router";

import {
  ArrowRight,
  LockKeyhole,
  UserPlus,
} from "lucide-react";

import {
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";

import { PublicLayout } from "@/components/site-shell";

import {
  Button,
  Field,
  SelectField,
} from "@/components/ui";

import { supabase } from "@/lib/supabase";

export const Route = createFileRoute(
  "/register",
)({
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();

  const [name, setName] =
    useState("");

  const [mobile, setMobile] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [userType, setUserType] =
    useState("");

  const [location, setLocation] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  function handleMobileChange(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const digitsOnly =
      event.target.value
        .replace(/\D/g, "")
        .slice(0, 10);

    setMobile(digitsOnly);
  }

  function validateForm() {
    const cleanName =
      name.trim();

    const cleanEmail =
      email.trim().toLowerCase();

    const cleanLocation =
      location.trim();

    /*
     * NAME
     * Only letters and spaces.
     * 2 to 50 characters.
     */
    if (
      !/^[A-Za-z ]{2,50}$/.test(
        cleanName,
      )
    ) {
      return "Please enter a valid name using only letters and spaces.";
    }

    /*
     * MOBILE
     * Indian mobile number:
     * 10 digits and starts from 6-9.
     */
    if (
      !/^[6-9][0-9]{9}$/.test(
        mobile,
      )
    ) {
      return "Please enter a valid 10-digit Indian mobile number.";
    }

    /*
     * EMAIL
     * Gmail only, matching the Contact form.
     */
    if (
      !/^[A-Za-z0-9._%+-]+@gmail\.com$/i.test(
        cleanEmail,
      )
    ) {
      return "Please enter a valid Gmail address.";
    }

    /*
     * USER TYPE
     */
    if (
      ![
        "Farmer",
        "Buyer",
        "FPO",
      ].includes(userType)
    ) {
      return "Please select your account type.";
    }

    /*
     * LOCATION
     */
    if (
      cleanLocation.length <
      2
    ) {
      return "Please enter your location.";
    }

    if (
      cleanLocation.length >
      100
    ) {
      return "Location must be less than 100 characters.";
    }

    /*
     * PASSWORD
     *
     * Minimum 8 characters
     * At least one uppercase
     * At least one lowercase
     * At least one number
     * At least one special character
     */
    if (
      password.length < 8
    ) {
      return "Password must contain at least 8 characters.";
    }

    if (
      !/[A-Z]/.test(password)
    ) {
      return "Password must contain at least one uppercase letter.";
    }

    if (
      !/[a-z]/.test(password)
    ) {
      return "Password must contain at least one lowercase letter.";
    }

    if (
      !/[0-9]/.test(password)
    ) {
      return "Password must contain at least one number.";
    }

    if (
      !/[^A-Za-z0-9]/.test(
        password,
      )
    ) {
      return "Password must contain at least one special character.";
    }

    /*
     * CONFIRM PASSWORD
     */
    if (
      password !==
      confirmPassword
    ) {
      return "Password and confirm password do not match.";
    }

    return "";
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const validationError =
      validateForm();

    if (validationError) {
      setError(
        validationError,
      );

      return;
    }

    setLoading(true);

    const cleanName =
      name.trim();

    const cleanEmail =
      email.trim().toLowerCase();

    const cleanLocation =
      location.trim();

    /*
     * Create Supabase Auth account.
     *
     * Password is sent directly to Supabase Auth.
     * We never store it in localStorage/database ourselves.
     */
    const {
      data: authData,
      error: authError,
    } =
      await supabase.auth.signUp({
        email: cleanEmail,
        password,
      });

    if (
      authError ||
      !authData.user
    ) {
      setError(
        authError?.message ||
          "Account creation failed. Please try again.",
      );

      setLoading(false);

      return;
    }

    /*
     * Store only non-sensitive profile information.
     *
     * Password is NOT stored in profiles.
     */
    const {
      error: profileError,
    } = await supabase
      .from("profiles")
      .insert({
        id: authData.user.id,
        name: cleanName,
        mobile: `+91${mobile}`,
        email: cleanEmail,
        user_type: userType,
        location: cleanLocation,
      });

    if (profileError) {
      console.error(
        "Profile creation error:",
        profileError,
      );

      /*
       * Remove the current auth session if profile creation failed.
       *
       * The Auth account itself may still exist in Supabase.
       * It is intentionally not possible to delete another Auth user
       * from the browser using the public key.
       */
      await supabase.auth.signOut();

      setError(
        "Account was created, but profile setup failed. Please contact support or try again with another account.",
      );

      setLoading(false);

      return;
    }

    /*
     * Store only safe profile data locally.
     * NEVER store password.
     */
    localStorage.setItem(
      "kisanmitra_user",
      JSON.stringify({
        id: authData.user.id,
        name: cleanName,
        mobile: `+91${mobile}`,
        email: cleanEmail,
        userType,
        location: cleanLocation,
      }),
    );

    setSuccess(
      "Account created successfully. Redirecting to your dashboard...",
    );

    setLoading(false);

    /*
     * Role-based dashboard redirect.
     */
    if (
      userType === "Farmer"
    ) {
      navigate({
        to: "/dashboard/farmer",
      });

      return;
    }

    if (
      userType === "Buyer"
    ) {
      navigate({
        to: "/dashboard/buyer",
      });

      return;
    }

    navigate({
      to: "/dashboard/fpo",
    });
  }

  return (
    <PublicLayout>
      <section className="min-h-[calc(100vh-80px)] bg-secondary px-4 py-12 sm:px-6 lg:px-8">

        <div className="mx-auto w-full max-w-2xl">

          <div className="rounded-2xl border border-border bg-card p-6 shadow-xl sm:p-8">

            {/* ICON */}

            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">

              <UserPlus className="size-7" />

            </div>

            {/* HEADER */}

            <div className="mt-5 text-center">

              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                KisanMitra AI
              </p>

              <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
                Create your account
              </h1>

              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Enter your details to create your Farmer, Buyer or FPO account.
              </p>

            </div>

            {/* FORM */}

            <form
              className="mt-8 grid gap-5 sm:grid-cols-2"
              onSubmit={
                handleSubmit
              }
              noValidate
            >

              {/* NAME */}

              <div className="sm:col-span-2">

                <Field
                  label="Full Name"
                  name="name"
                  value={name}
                  onChange={(
                    event,
                  ) =>
                    setName(
                      event.target.value,
                    )
                  }
                  placeholder="Enter your full name"
                  required
                  minLength={2}
                  maxLength={50}
                  pattern="[A-Za-z ]{2,50}"
                  autoComplete="name"
                />

              </div>

              {/* MOBILE */}

              <div>

                <label
                  htmlFor="mobile"
                  className="mb-2 block text-sm font-semibold"
                >
                  Mobile Number{" "}
                  <span className="text-red-600">
                    *
                  </span>
                </label>

                <div className="flex">

                  <span className="inline-flex h-11 items-center rounded-l-lg border border-r-0 border-border bg-muted px-3 text-sm font-semibold text-muted-foreground">
                    +91
                  </span>

                  <input
                    id="mobile"
                    name="mobile"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    value={mobile}
                    onChange={
                      handleMobileChange
                    }
                    placeholder="10-digit mobile number"
                    maxLength={10}
                    minLength={10}
                    required
                    pattern="[6-9][0-9]{9}"
                    className="h-11 min-w-0 flex-1 rounded-r-lg border border-border bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />

                </div>

                <p className="mt-1 text-xs text-muted-foreground">
                  Enter a valid 10-digit Indian mobile number.
                </p>

              </div>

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
                  Gmail address required.
                </p>

              </div>

              {/* USER TYPE */}

              <SelectField
                label="Account Type"
                name="userType"
                value={userType}
                onChange={(
                  event,
                ) =>
                  setUserType(
                    event.target.value,
                  )
                }
                required
              >

                <option
                  value=""
                  disabled
                >
                  Select account type
                </option>

                <option value="Farmer">
                  Farmer
                </option>

                <option value="Buyer">
                  Buyer
                </option>

                <option value="FPO">
                  FPO
                </option>

              </SelectField>

              {/* LOCATION */}

              <Field
                label="Location"
                name="location"
                value={location}
                onChange={(
                  event,
                ) =>
                  setLocation(
                    event.target.value,
                  )
                }
                placeholder="City / District / State"
                required
                minLength={2}
                maxLength={100}
                autoComplete="address-level2"
              />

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
                  placeholder="Create a strong password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                />

                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  8+ characters, uppercase, lowercase, number and special character.
                </p>

              </div>

              {/* CONFIRM PASSWORD */}

              <Field
                label="Confirm Password"
                name="confirmPassword"
                type="password"
                value={
                  confirmPassword
                }
                onChange={(
                  event,
                ) =>
                  setConfirmPassword(
                    event.target
                      .value,
                  )
                }
                placeholder="Re-enter your password"
                required
                minLength={8}
                autoComplete="new-password"
              />

              {/* SECURITY NOTE */}

              <div className="sm:col-span-2 rounded-lg border border-border bg-muted/50 p-4">

                <div className="flex gap-3">

                  <LockKeyhole className="mt-0.5 size-5 shrink-0 text-primary" />

                  <div>

                    <p className="text-sm font-bold">
                      Your information is protected
                    </p>

                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      Your password is securely handled by Supabase Authentication and is never stored in your profile data or browser storage.
                    </p>

                  </div>

                </div>

              </div>

              {/* ERROR */}

              {error && (
                <div className="sm:col-span-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">

                  {error}

                </div>
              )}

              {/* SUCCESS */}

              {success && (
                <div className="sm:col-span-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm font-medium text-green-700">

                  {success}

                </div>
              )}

              {/* SUBMIT */}

              <Button
                type="submit"
                disabled={loading}
                className="min-h-11 sm:col-span-2"
              >

                {loading
                  ? "Creating account..."
                  : "Create Account"}

                {!loading && (
                  <ArrowRight className="size-4" />
                )}

              </Button>

            </form>

            {/* LOGIN */}

            <p className="mt-6 text-center text-sm text-muted-foreground">

              Already have an account?

              <Link
                to="/login"
                className="ml-1 font-bold text-primary hover:underline"
              >
                Login
              </Link>

            </p>

          </div>

        </div>

      </section>
    </PublicLayout>
  );
}