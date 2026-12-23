import { useState } from "react";
import { Button, Field, SelectField } from "./ui";
import { supabase } from "../lib/supabase";

const CROPS = [
  "Tomato",
  "Potato",
  "Onion",
  "Wheat",
  "Rice",
  "Maize",
  "Cauliflower",
  "Cabbage",
  "Carrot",
  "Peas",
  "Brinjal",
  "Okra",
  "Green Chilli",
  "Capsicum",
  "Garlic",
  "Ginger",
  "Mustard",
  "Gram",
  "Arhar Dal",
  "Moong",
  "Urad",
  "Soybean",
  "Groundnut",
  "Banana",
  "Mango",
  "Apple",
  "Guava",
  "Pomegranate",
  "Bajra",
  "Barley",
];

type LotStatus = "Draft" | "Listed";

export function LotForm({
  onComplete,
}: {
  onComplete?: (status: LotStatus) => void;
}) {
  const [saved, setSaved] = useState<LotStatus | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const finish = async (
    status: LotStatus,
    formData: FormData
  ) => {
    setSaving(true);
    setError("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        throw new Error("Please login first to create a lot.");
      }

      const crop = String(formData.get("crop") ?? "").trim();
      const quantity = Number(formData.get("quantity"));
      const quality = String(formData.get("quality") ?? "").trim();
      const harvestDate = String(formData.get("harvestDate") ?? "").trim();
      const location = String(formData.get("location") ?? "").trim();
      const expectedPrice = Number(formData.get("expectedPrice"));
      const availableDate = String(
        formData.get("availableDate") ?? ""
      ).trim();

      if (!crop) {
        throw new Error("Please select a crop.");
      }

      if (!quantity || quantity <= 0) {
        throw new Error("Please enter a valid quantity.");
      }

      if (!quality) {
        throw new Error("Please select quality.");
      }

      if (!harvestDate) {
        throw new Error("Please select harvest date.");
      }

      if (!location) {
        throw new Error("Please enter location.");
      }

      if (Number.isNaN(expectedPrice) || expectedPrice < 0) {
        throw new Error("Please enter a valid expected price.");
      }

      if (!availableDate) {
        throw new Error("Please select available date.");
      }

      const { error: insertError } = await supabase
        .from("lots")
        .insert({
          farmer_id: user.id,
          crop,
          quantity_kg: quantity,
          quality_grade: quality,
          expected_price_per_kg: expectedPrice,
          market_name: null,
          location,
          status,
          harvest_date: harvestDate,
          available_date: availableDate,
        });

      if (insertError) {
        throw insertError;
      }

      setSaved(status);
      onComplete?.(status);
    } catch (err) {
      console.error("Lot creation failed:", err);

      const message =
        err instanceof Error
          ? err.message
          : "Unable to create lot. Please try again.";

      setError(message);
    } finally {
      setSaving(false);
    }
  };

  if (saved) {
    return (
      <div className="rounded-lg bg-primary-soft p-6 text-center">
        <p className="text-lg font-bold text-primary-strong">
          Lot{" "}
          {saved === "Draft"
            ? "saved as draft"
            : "created successfully"}
        </p>

        <p className="mt-2 text-sm text-primary-strong">
          Status: {saved}. You can track offers and next steps from your
          farmer dashboard.
        </p>
      </div>
    );
  }

  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        void finish("Listed", new FormData(event.currentTarget));
      }}
    >
      <SelectField
        label="Crop"
        name="crop"
        defaultValue="Tomato"
        required
      >
        {CROPS.map((crop) => (
          <option key={crop} value={crop}>
            {crop}
          </option>
        ))}
      </SelectField>

      <Field
        label="Quantity (kg)"
        name="quantity"
        type="number"
        min="1"
        defaultValue="500"
        required
      />

      <SelectField
        label="Quality"
        name="quality"
        defaultValue="Grade A"
        required
      >
        <option value="Grade A">Grade A</option>
        <option value="Grade B">Grade B</option>
        <option value="FAQ">FAQ</option>
      </SelectField>

      <Field
        label="Harvest date"
        name="harvestDate"
        type="date"
        required
      />

      <Field
        label="Location"
        name="location"
        defaultValue="Ghaziabad"
        required
      />

      <Field
        label="Expected price/kg"
        name="expectedPrice"
        type="number"
        min="0"
        defaultValue="30"
        required
      />

      <Field
        label="Available from"
        name="availableDate"
        type="date"
        required
      />

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="secondary"
          disabled={saving}
          onClick={() => {
            const form = document.querySelector(
              "form"
            ) as HTMLFormElement | null;

            if (form) {
              void finish("Draft", new FormData(form));
            }
          }}
        >
          {saving ? "Saving..." : "Save Draft"}
        </Button>

        <Button type="submit" disabled={saving}>
          {saving ? "Creating..." : "Create Lot"}
        </Button>
      </div>
    </form>
  );
}