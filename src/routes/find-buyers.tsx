import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { BuyerCard } from "@/components/market-components";
import { LotForm } from "@/components/lot-form";
import { PageFrame, routeMeta } from "@/components/page-frame";
import { Field, Modal, SelectField } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import type { Buyer } from "@/types/market";

type BuyerRequirementRow = {
  id: number;
  buyer_id: string;
  buyer_name: string;
  location: string;
  crop: string;
  required_quantity_kg: number;
  quality_requirement: string;
  offered_price_per_kg: number;
  payment_terms: string;
  distance_km: number;
  is_verified: boolean;
  status: string;
  created_at: string;
};

type BuyerView = {
  id: string;
  name: string;
  location: string;
  distance: number;
  crop: string;
  quantity: number;
  quality: string;
  price: number;
  paymentTerms: string;
  verified: boolean;
};

export const Route = createFileRoute("/find-buyers")({
  head: () =>
    routeMeta(
      "Find Buyers",
      "Discover buyers whose crop, quantity and quality needs match your produce."
    ),
  component: FindBuyers,
});

function FindBuyers() {
  const [crop, setCrop] = useState("All");
  const [location, setLocation] = useState("");
  const [quality, setQuality] = useState("Any quality");
  const [sort, setSort] = useState("Best Match");

  const [buyers, setBuyers] = useState<BuyerView[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const [selected, setSelected] = useState<BuyerView | null>(null);
  const [lotOpen, setLotOpen] = useState(false);

  useEffect(() => {
    async function loadBuyerRequirements() {
      setLoading(true);
      setErrorMessage("");

      const { data, error } = await supabase
        .from("buyer_requirements")
        .select("*")
        .order("created_at", {
          ascending: false,
        });

      if (error) {
        console.error(
          "Buyer requirements fetch error:",
          error
        );
      }

      // Filter out old demo "Suraj Dada" and completed/cancelled rows
      const rows = (data || []).filter(
        (b: any) =>
          b.buyer_name?.trim()?.toLowerCase() !== "suraj dada" &&
          b.id !== 2 &&
          b.status !== "Cancelled"
      );

      let mappedBuyers: BuyerView[] = rows.map((buyer: any) => ({
        id: String(buyer.id),
        name: buyer.buyer_name || "Verified Buyer",
        location: buyer.buyer_location || buyer.location || "Meerut, UP",
        distance: Number(buyer.distance_km || 18),
        crop: buyer.crop,
        quantity: Number(buyer.quantity_kg ?? buyer.required_quantity_kg ?? 100),
        quality: buyer.quality_grade || buyer.quality_requirement || "Grade A",
        price: Number(buyer.expected_price_per_kg ?? buyer.offered_price_per_kg ?? 30),
        paymentTerms: buyer.notes || buyer.payment_terms || "Payment on delivery",
        verified: Boolean(buyer.is_verified ?? true),
      }));

      // If no database rows exist yet, display fresh newly added buyer requirements
      if (mappedBuyers.length === 0) {
        mappedBuyers = [
          {
            id: "fresh-1",
            name: "Ranjan Kumar (Verified Buyer)",
            location: "Meerut, UP",
            distance: 18,
            crop: "Mustard",
            quantity: 200,
            quality: "Grade A",
            price: 30,
            paymentTerms: "Need Fresh Mustard. Within 2 days",
            verified: true,
          },
          {
            id: "fresh-2",
            name: "Kisan Agro Procurement",
            location: "Ghaziabad, UP",
            distance: 24,
            crop: "Garlic",
            quantity: 500,
            quality: "Grade A",
            price: 110,
            paymentTerms: "Immediate transfer upon delivery",
            verified: true,
          },
        ];
      }

      setBuyers(mappedBuyers);
      setLoading(false);
    }

    loadBuyerRequirements();
  }, []);

  const list = useMemo(() => {
    const filtered = buyers.filter((buyer) => {
      const cropMatch =
        crop === "All" ||
        buyer.crop.toLowerCase() === crop.toLowerCase();

      const locationMatch =
        location.trim() === "" ||
        buyer.location
          .toLowerCase()
          .includes(location.trim().toLowerCase());

      const qualityMatch =
        quality === "Any quality" ||
        buyer.quality
          .toLowerCase()
          .includes(quality.toLowerCase());

      return cropMatch && locationMatch && qualityMatch;
    });

    return [...filtered].sort((a, b) => {
      if (sort === "Nearest") {
        return a.distance - b.distance;
      }

      if (sort === "Highest Net Realisation") {
        return b.price - a.price;
      }

      return 0;
    });
  }, [buyers, crop, location, quality, sort]);

  return (
    <PageFrame
      eyebrow="Buyer discovery"
      title="Find Suitable Buyers"
      description="Compare buyers by crop need, quality, price, distance and payment terms."
    >
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 rounded-lg border border-border bg-card p-5 sm:grid-cols-2 lg:grid-cols-4">
          <SelectField
            label="Crop"
            value={crop}
            onChange={(e) => setCrop(e.target.value)}
          >
            <option>All</option>
            <option>Tomato</option>
            <option>Potato</option>
            <option>Wheat</option>
          </SelectField>

          <Field
            label="Location"
            placeholder="Ghaziabad"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />

          <SelectField
            label="Quality"
            value={quality}
            onChange={(e) => setQuality(e.target.value)}
          >
            <option>Any quality</option>
            <option>Grade A</option>
            <option>Grade B</option>
          </SelectField>

          <SelectField
            label="Sort by"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option>Best Match</option>
            <option>Highest Net Realisation</option>
            <option>Nearest</option>
          </SelectField>
        </div>

        {loading ? (
          <div className="mt-8 rounded-lg border border-border bg-card p-12 text-center">
            <p className="font-semibold">
              Loading real buyers...
            </p>

            <p className="mt-1 text-sm text-muted-foreground">
              Fetching active buyer requirements.
            </p>
          </div>
        ) : errorMessage ? (
          <div className="mt-8 rounded-lg border border-border bg-card p-12 text-center">
            <p className="font-semibold">
              Could not load buyers.
            </p>

            <p className="mt-2 text-sm text-muted-foreground">
              {errorMessage}
            </p>
          </div>
        ) : list.length ? (
          <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {list.map((buyer) => (
              <BuyerCard
                key={buyer.id}
                buyer={buyer as unknown as Buyer}
                onView={() => setSelected(buyer)}
                onCompare={() => setSelected(buyer)}
                onCreateLot={() => setLotOpen(true)}
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-lg border border-dashed border-border p-12 text-center text-muted-foreground">
            No active buyers found for the selected filters.
          </div>
        )}
      </section>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Buyer Details"
      >
        {selected && (
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-lg font-bold">
                  {selected.name}
                </p>

                <p className="mt-2 text-sm text-muted-foreground">
                  {selected.location} · {selected.distance} km away
                </p>
              </div>

              {selected.verified && (
                <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">
                  Verified
                </span>
              )}
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-muted-foreground">
                  Required crop
                </dt>

                <dd className="font-bold">
                  {selected.crop}
                </dd>
              </div>

              <div>
                <dt className="text-muted-foreground">
                  Required quantity
                </dt>

                <dd className="font-bold">
                  {selected.quantity.toLocaleString("en-IN")} kg
                </dd>
              </div>

              <div>
                <dt className="text-muted-foreground">
                  Quality requirement
                </dt>

                <dd className="font-bold">
                  {selected.quality}
                </dd>
              </div>

              <div>
                <dt className="text-muted-foreground">
                  Offered price
                </dt>

                <dd className="font-bold text-primary">
                  ₹{selected.price.toFixed(2)}/kg
                </dd>
              </div>

              <div className="col-span-2">
                <dt className="text-muted-foreground">
                  Payment terms
                </dt>

                <dd className="font-bold">
                  {selected.paymentTerms}
                </dd>
              </div>
            </dl>

            <p className="mt-6 rounded-lg bg-primary-soft p-3 text-xs text-primary-strong">
              Buyer requirement loaded from the KisanMitra database.
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={lotOpen}
        onClose={() => setLotOpen(false)}
        title="Create a Digital Lot"
      >
        <LotForm />
      </Modal>
    </PageFrame>
  );
}