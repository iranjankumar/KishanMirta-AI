import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageFrame, routeMeta } from "@/components/page-frame";
import { Button, Field, SelectField } from "@/components/ui";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/contact")({
  head: () =>
    routeMeta("Contact", "Contact the KisanMitra AI prototype team."),
  component: Contact,
});

function Contact() {
  const [sent, setSent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [userType, setUserType] = useState("Farmer");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanMessage = message.trim();

    // Name validation
    const nameRegex = /^[A-Za-z ]{2,50}$/;

    if (!cleanName) {
      setError("Name is mandatory.");
      return;
    }

    if (!nameRegex.test(cleanName)) {
      setError("Name should contain only letters and spaces.");
      return;
    }

    // Gmail validation
    const emailRegex = /^[A-Za-z0-9._%+-]+@gmail\.com$/i;

    if (!cleanEmail) {
      setError("Email is mandatory.");
      return;
    }

    if (!emailRegex.test(cleanEmail)) {
      setError("Please enter a valid Gmail address, e.g. name@gmail.com.");
      return;
    }

    // Phone validation
    const phoneRegex = /^[6-9][0-9]{9}$/;

    if (!cleanPhone) {
      setError("Phone number is mandatory.");
      return;
    }

    if (!phoneRegex.test(cleanPhone)) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    // User type validation
    if (!userType) {
      setError("Please select your user type.");
      return;
    }

    // Message validation
    if (!cleanMessage) {
      setError("Message is mandatory.");
      return;
    }

    if (cleanMessage.length < 10) {
      setError("Message should contain at least 10 characters.");
      return;
    }

    setSaving(true);

    const { error: insertError } = await supabase
      .from("contact_messages")
      .insert([
        {
          name: cleanName,
          email: cleanEmail,
          phone: `+91${cleanPhone}`,
          user_type: userType,
          message: cleanMessage,
        },
      ]);

    if (insertError) {
      console.error("Contact form error:", insertError);

      setError("Message save nahi ho saka. Please try again.");
      setSaving(false);
      return;
    }

    setSent(true);
    setSaving(false);

    setName("");
    setEmail("");
    setPhone("");
    setUserType("Farmer");
    setMessage("");
  }

  return (
    <PageFrame
      eyebrow="Contact"
      title="Speak With the KisanMitra AI Team"
      description="Share your interest as a farmer, FPO, buyer or agricultural market participant."
    >
      <section className="mx-auto grid max-w-5xl gap-8 px-4 py-16 sm:px-6 md:grid-cols-[0.65fr_1.35fr]">
        <div>
          <h2 className="text-xl font-bold">Project information</h2>

          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            SIH26132 — Strengthening Market Linkages and Price Discovery for
            Farmers.
          </p>

          <p className="mt-5 text-sm leading-6 text-muted-foreground">
            Your contact information and message are securely submitted to
            the KisanMitra AI backend for project communication.
          </p>
        </div>

        {sent ? (
          <div className="rounded-lg bg-primary-soft p-8">
            <h2 className="text-xl font-bold text-primary-strong">
              Message submitted successfully
            </h2>

            <p className="mt-2 text-sm leading-6 text-primary-strong">
              Thank you. Your message has been saved successfully.
            </p>

            <button
              type="button"
              onClick={() => setSent(false)}
              className="mt-5 text-sm font-semibold text-primary underline underline-offset-4"
            >
              Send another message
            </button>
          </div>
        ) : (
          <form
            className="grid gap-4 rounded-lg border border-border bg-card p-6 sm:grid-cols-2"
            onSubmit={handleSubmit}
            noValidate
          >
            {/* Name */}
            <div>
              <Field
                label="Name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
              />
            </div>

            {/* Email */}
            <div>
              <Field
                label="Email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@gmail.com"
              />
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-semibold">
                Phone <span className="text-destructive">*</span>
              </label>

              <div className="mt-2 flex overflow-hidden rounded-lg border border-input bg-background focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
                <span className="flex items-center border-r border-input bg-muted px-3 text-sm font-medium text-muted-foreground">
                  +91
                </span>

                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => {
                    const digits = e.target.value
                      .replace(/\D/g, "")
                      .slice(0, 10);

                    setPhone(digits);
                  }}
                  placeholder="9876543210"
                  inputMode="numeric"
                  maxLength={10}
                  className="w-full bg-background px-3 py-2 text-sm outline-none"
                />
              </div>
            </div>

            {/* User Type */}
            <div>
              <SelectField
                label="User Type"
                required
                value={userType}
                onChange={(e) => setUserType(e.target.value)}
              >
                <option value="">Select user type</option>
                <option value="Farmer">Farmer</option>
                <option value="FPO">FPO</option>
                <option value="Buyer">Buyer</option>
                <option value="Other">Other</option>
              </SelectField>
            </div>

            {/* Message */}
            <label className="block text-sm font-semibold sm:col-span-2">
              Message <span className="text-destructive">*</span>

              <textarea
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-2 min-h-32 w-full rounded-lg border border-input bg-background p-3 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                placeholder="Write your message..."
              />
            </label>

            {/* Error */}
            {error && (
              <p className="text-sm font-medium text-destructive sm:col-span-2">
                {error}
              </p>
            )}

            {/* Submit */}
            <Button
              type="submit"
              className="sm:col-span-2"
              disabled={saving}
            >
              {saving ? "Saving..." : "Send Message"}
            </Button>
          </form>
        )}
      </section>
    </PageFrame>
  );
}