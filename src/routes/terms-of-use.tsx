import { createFileRoute } from "@tanstack/react-router";
import { PublicLayout } from "@/components/site-shell";

export const Route = createFileRoute("/terms-of-use")({
  head: () => ({
    meta: [
      {
        title: "Terms of Use | KisanMitra AI",
      },
      {
        name: "description",
        content:
          "Terms of Use for KisanMitra AI.",
      },
    ],
  }),
  component: TermsOfUse,
});

function TermsOfUse() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">
          KisanMitra AI
        </p>

        <h1 className="mt-3 text-4xl font-extrabold tracking-tight">
          Terms of Use
        </h1>

        <p className="mt-4 text-sm text-muted-foreground">
          Last updated: 2026
        </p>

        <div className="mt-10 space-y-8 text-sm leading-7 text-muted-foreground">
          <section>
            <h2 className="text-xl font-bold text-foreground">
              1. Use of KisanMitra AI
            </h2>
            <p className="mt-3">
              KisanMitra AI provides agricultural market information,
              comparisons and decision-support tools. By using the platform,
              you agree to use it responsibly and only for lawful purposes.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground">
              2. Account Information
            </h2>
            <p className="mt-3">
              Users are responsible for providing accurate information when
              creating an account and for keeping their account credentials
              secure.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground">
              3. Market Information
            </h2>
            <p className="mt-3">
              Market prices, buyer requirements, transportation estimates and
              other information may change over time. Information displayed by
              KisanMitra AI should not be treated as a guaranteed price,
              guaranteed buyer offer or guaranteed profit.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground">
              4. Recommendations
            </h2>
            <p className="mt-3">
              Selling recommendations are intended to help users compare
              available options. Users remain responsible for their own
              commercial, financial and agricultural decisions.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground">
              5. Buyer and Seller Information
            </h2>
            <p className="mt-3">
              Users should verify buyer identity, requirements, payment terms,
              quantity, quality requirements and transaction conditions before
              completing any transaction.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground">
              6. Platform Availability
            </h2>
            <p className="mt-3">
              We may update, modify or temporarily suspend parts of the
              platform for maintenance, improvements or other operational
              reasons.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground">
              7. Responsible Use
            </h2>
            <p className="mt-3">
              Users must not misuse the platform, attempt to access another
              user's account, submit misleading information or interfere with
              the operation and security of the service.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground">
              8. Changes to These Terms
            </h2>
            <p className="mt-3">
              These Terms of Use may be updated as KisanMitra AI evolves.
              Updated terms will be reflected on this page.
            </p>
          </section>
        </div>
      </section>
    </PublicLayout>
  );
}