import { createFileRoute } from "@tanstack/react-router";
import { PublicLayout } from "@/components/site-shell";

export const Route = createFileRoute("/privacy-policy")({
  head: () => ({
    meta: [
      {
        title: "Privacy Policy | KisanMitra AI",
      },
      {
        name: "description",
        content:
          "Privacy Policy for KisanMitra AI.",
      },
    ],
  }),
  component: PrivacyPolicy,
});

function PrivacyPolicy() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">
          KisanMitra AI
        </p>

        <h1 className="mt-3 text-4xl font-extrabold tracking-tight">
          Privacy Policy
        </h1>

        <p className="mt-4 text-sm text-muted-foreground">
          Last updated: 2026
        </p>

        <div className="mt-10 space-y-8 text-sm leading-7 text-muted-foreground">
          <section>
            <h2 className="text-xl font-bold text-foreground">
              1. Information We Collect
            </h2>
            <p className="mt-3">
              KisanMitra AI may collect information provided during account
              registration, such as your name, mobile number, email address,
              location and account type.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground">
              2. How We Use Information
            </h2>
            <p className="mt-3">
              Information may be used to provide account access, personalise
              dashboards, support market analysis, connect users with relevant
              marketplace features and improve the KisanMitra AI experience.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground">
              3. Market and Agricultural Data
            </h2>
            <p className="mt-3">
              KisanMitra AI may use market prices, crop information, buyer
              requirements and related agricultural market information to
              provide decision-support features.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground">
              4. Account Security
            </h2>
            <p className="mt-3">
              Account authentication is handled through secure authentication
              services. Users should keep their login credentials confidential
              and should not share their passwords with others.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground">
              5. Data Sharing
            </h2>
            <p className="mt-3">
              We do not intend to sell personal information. Information may be
              processed by services required to operate authentication,
              databases and application functionality.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground">
              6. Data Accuracy
            </h2>
            <p className="mt-3">
              Market information and recommendations are provided for
              decision-support purposes. Users should independently verify
              important prices, buyer information and transaction details
              before making commercial decisions.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground">
              7. Contact
            </h2>
            <p className="mt-3">
              If you have questions about this Privacy Policy or your account
              information, please contact the KisanMitra AI project team.
            </p>
          </section>
        </div>
      </section>
    </PublicLayout>
  );
}