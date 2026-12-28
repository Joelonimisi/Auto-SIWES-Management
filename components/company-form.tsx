"use client";

import { useState, type FormEvent } from "react";
import type { CompanyInput, CompanyRecord } from "@/lib/company";
import {
  Field,
  FormError,
  NIGERIAN_STATES,
  inputClasses,
  primaryButtonClasses,
} from "./form-fields";

export function companyToInput(company: CompanyRecord): CompanyInput {
  return {
    name: company.name,
    industry: company.industry ?? "",
    state: company.state ?? "",
    city: company.city ?? "",
    address: company.address ?? "",
    website: company.website ?? "",
    officialEmail: company.official_email ?? "",
    cacNumber: company.cac_number ?? "",
  };
}

const EMPTY: CompanyInput = {
  name: "",
  industry: "",
  state: "Kogi",
  city: "",
  address: "",
  website: "",
  officialEmail: "",
  cacNumber: "",
};

/**
 * Company registration / profile form. Verification fields are never part
 * of this form — only an admin can change them (guard trigger enforces).
 */
export function CompanyForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: CompanyInput;
  submitLabel: string;
  onSubmit: (input: CompanyInput) => Promise<string | null>;
}) {
  const [values, setValues] = useState<CompanyInput>(initial ?? EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof CompanyInput, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function set<K extends keyof CompanyInput>(key: K, value: CompanyInput[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors: Partial<Record<keyof CompanyInput, string>> = {};
    if (values.name.trim().length < 2) nextErrors.name = "Enter the organisation's name.";
    if (!values.state) nextErrors.state = "Choose a state.";
    if (!values.city.trim()) nextErrors.city = "Enter the city.";
    if (
      values.officialEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.officialEmail.trim())
    ) {
      nextErrors.officialEmail = "That email address does not look right.";
    }
    if (values.website.trim() && !/^https?:\/\/\S+$/.test(values.website.trim())) {
      nextErrors.website = "Use a full URL starting with https://";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setFormError(null);
    const error = await onSubmit(values);
    setSubmitting(false);
    if (error) setFormError(error);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <Field label="Organisation name" htmlFor="company-name" error={errors.name}>
        <input
          id="company-name"
          type="text"
          required
          value={values.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="e.g. Lokoja Digital Works"
          className={inputClasses}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Industry" htmlFor="company-industry">
          <input
            id="company-industry"
            type="text"
            value={values.industry}
            onChange={(e) => set("industry", e.target.value)}
            placeholder="e.g. Software & IT services"
            className={inputClasses}
          />
        </Field>
        <Field
          label="Official email"
          htmlFor="company-email"
          hint="Your organisation's email domain speeds up verification."
          error={errors.officialEmail}
        >
          <input
            id="company-email"
            type="email"
            value={values.officialEmail}
            onChange={(e) => set("officialEmail", e.target.value)}
            placeholder="hr@yourcompany.ng"
            className={inputClasses}
          />
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="State" htmlFor="company-state" error={errors.state}>
          <select
            id="company-state"
            required
            value={values.state}
            onChange={(e) => set("state", e.target.value)}
            className={inputClasses}
          >
            <option value="">Choose a state</option>
            {NIGERIAN_STATES.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </select>
        </Field>
        <Field label="City" htmlFor="company-city" error={errors.city}>
          <input
            id="company-city"
            type="text"
            required
            value={values.city}
            onChange={(e) => set("city", e.target.value)}
            placeholder="e.g. Lokoja"
            className={inputClasses}
          />
        </Field>
      </div>

      <Field label="Office address" htmlFor="company-address">
        <input
          id="company-address"
          type="text"
          value={values.address}
          onChange={(e) => set("address", e.target.value)}
          placeholder="Street, area, city"
          className={inputClasses}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Website" htmlFor="company-website" error={errors.website}>
          <input
            id="company-website"
            type="url"
            value={values.website}
            onChange={(e) => set("website", e.target.value)}
            placeholder="https://yourcompany.ng"
            className={inputClasses}
          />
        </Field>
        <Field
          label="CAC registration number (optional)"
          htmlFor="company-cac"
          hint="Helps the admin verify the organisation exists."
        >
          <input
            id="company-cac"
            type="text"
            value={values.cacNumber}
            onChange={(e) => set("cacNumber", e.target.value)}
            placeholder="RC 1234567"
            className={inputClasses}
          />
        </Field>
      </div>

      <FormError message={formError} />

      <button type="submit" disabled={submitting} className={primaryButtonClasses}>
        {submitting ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}
