"use client";

import { useState, type FormEvent } from "react";
import type { PlacementInput, PlacementRecord } from "@/lib/company";
import type { PlacementStatus, StipendType, WorkMode } from "@/lib/types";
import {
  Field,
  FormError,
  NIGERIAN_STATES,
  inputClasses,
  primaryButtonClasses,
  secondaryButtonClasses,
} from "./form-fields";

export const COURSE_SUGGESTIONS = [
  "Computer Science",
  "Information Systems",
  "Software Engineering",
  "Computer Engineering",
  "Electrical Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Chemical Engineering",
  "Industrial Chemistry",
  "Microbiology",
  "Biochemistry",
  "Physics",
  "Mathematics",
  "Statistics",
  "Geology",
  "Agricultural Science",
  "Accounting",
  "Business Administration",
  "Mass Communication",
  "Public Administration",
];

interface FormValues {
  title: string;
  department: string;
  description: string;
  responsibilities: string;
  requirements: string;
  state: string;
  city: string;
  workMode: WorkMode;
  slots: string;
  durationMonths: string;
  startWindow: string;
  stipendType: StipendType;
  stipendAmount: string;
  deadline: string;
  courses: string;
}

export function placementToFormValues(placement: PlacementRecord): FormValues {
  return {
    title: placement.title,
    department: placement.department ?? "",
    description: placement.description,
    responsibilities: placement.responsibilities.join("\n"),
    requirements: placement.requirements.join("\n"),
    state: placement.state,
    city: placement.city,
    workMode: placement.work_mode,
    slots: String(placement.slots),
    durationMonths: String(placement.duration_months),
    startWindow: placement.start_window ?? "",
    stipendType: placement.stipend_type,
    stipendAmount: placement.stipend_amount != null ? String(placement.stipend_amount) : "",
    deadline: placement.deadline,
    courses: placement.courses.join(", "),
  };
}

const EMPTY: FormValues = {
  title: "",
  department: "",
  description: "",
  responsibilities: "",
  requirements: "",
  state: "Kogi",
  city: "",
  workMode: "onsite",
  slots: "1",
  durationMonths: "6",
  startWindow: "",
  stipendType: "unpaid",
  stipendAmount: "",
  deadline: "",
  courses: "",
};

/**
 * Obvious fee-demand language. Students never pay for placement on this
 * platform, so listings asking for money are blocked at the form (admin
 * review and reports are the backstop). There is no attestation column in
 * the schema, so the checkbox below is enforced in the UI only.
 */
const FEE_LANGUAGE =
  /(application|registration|processing|placement|training)\s+fee|pay\s+(a\s+)?fee|fee\s+of\s*₦|charge\s+students|₦\s?[\d,]+\s+(fee|charge|payment)/i;

function lines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function PlacementForm({
  initial,
  currentStatus,
  onSave,
}: {
  initial?: FormValues;
  /** Existing status when editing; undefined for a new placement. */
  currentStatus?: PlacementStatus;
  onSave: (
    input: PlacementInput,
    status: Extract<PlacementStatus, "draft" | "pending_review">,
  ) => Promise<string | null>;
}) {
  const [values, setValues] = useState<FormValues>(initial ?? EMPTY);
  const [attested, setAttested] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues | "attested", string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [savingAs, setSavingAs] = useState<"draft" | "pending_review" | null>(null);

  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function validate(forReview: boolean): PlacementInput | null {
    const next: Partial<Record<keyof FormValues | "attested", string>> = {};
    if (values.title.trim().length < 5) next.title = "Give the placement a clear title.";
    if (values.description.trim().length < 40) {
      next.description = "Describe the placement in at least a few sentences (40+ characters).";
    }
    if (!values.state) next.state = "Choose a state.";
    if (!values.city.trim()) next.city = "Enter the city.";
    const slots = Number(values.slots);
    if (!Number.isInteger(slots) || slots < 1) next.slots = "Slots must be at least 1.";
    const duration = Number(values.durationMonths);
    if (!Number.isInteger(duration) || duration < 1 || duration > 12) {
      next.durationMonths = "Duration must be 1–12 months.";
    }
    if (!values.deadline) {
      next.deadline = "A deadline is required — listings auto-close after it.";
    } else if (forReview && values.deadline < new Date().toISOString().slice(0, 10)) {
      next.deadline = "The deadline has already passed. Pick a future date.";
    }
    let stipendAmount: number | null = null;
    if (values.stipendType === "paid") {
      stipendAmount = Number(values.stipendAmount);
      if (!Number.isFinite(stipendAmount) || stipendAmount <= 0) {
        next.stipendAmount = "Enter the monthly stipend in naira.";
      }
    }
    const courses = values.courses
      .split(",")
      .map((course) => course.trim())
      .filter(Boolean);
    if (forReview && courses.length === 0) {
      next.courses = "Add at least one course this placement accepts.";
    }
    if (forReview && !attested) {
      next.attested = "Confirm the no-fees attestation before submitting.";
    }
    const feeText = `${values.title} ${values.description} ${values.requirements}`;
    if (FEE_LANGUAGE.test(feeText)) {
      next.description =
        "This listing appears to ask students for money. Students never pay for placement on this platform — remove any fee language.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return null;
    return {
      title: values.title,
      department: values.department,
      description: values.description,
      responsibilities: lines(values.responsibilities),
      requirements: lines(values.requirements),
      state: values.state,
      city: values.city,
      workMode: values.workMode,
      slots,
      durationMonths: duration,
      startWindow: values.startWindow,
      stipendType: values.stipendType,
      stipendAmount,
      deadline: values.deadline,
      courses,
    };
  }

  async function handleSave(status: "draft" | "pending_review") {
    const input = validate(status === "pending_review");
    if (!input) return;
    setSavingAs(status);
    setFormError(null);
    const error = await onSave(input, status);
    setSavingAs(null);
    if (error) setFormError(error);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void handleSave("pending_review");
  }

  const editingLive = currentStatus === "approved";

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <Field label="Placement title" htmlFor="placement-title" error={errors.title}>
        <input
          id="placement-title"
          type="text"
          required
          value={values.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder="e.g. Software Development Intern (SIWES)"
          className={inputClasses}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Department" htmlFor="placement-department">
          <input
            id="placement-department"
            type="text"
            value={values.department}
            onChange={(e) => set("department", e.target.value)}
            placeholder="e.g. Engineering"
            className={inputClasses}
          />
        </Field>
        <Field
          label="Courses accepted"
          htmlFor="placement-courses"
          hint="Comma-separated, e.g. Computer Science, Information Systems."
          error={errors.courses}
        >
          <input
            id="placement-courses"
            type="text"
            value={values.courses}
            onChange={(e) => set("courses", e.target.value)}
            placeholder="Computer Science"
            list="course-suggestions"
            className={inputClasses}
          />
          <datalist id="course-suggestions">
            {COURSE_SUGGESTIONS.map((course) => (
              <option key={course} value={course} />
            ))}
          </datalist>
        </Field>
      </div>

      <Field
        label="Description"
        htmlFor="placement-description"
        hint="What the student will do and learn. Students never pay for placement — listings that demand money are removed."
        error={errors.description}
      >
        <textarea
          id="placement-description"
          required
          rows={5}
          value={values.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="Join our team for a 6-month SIWES placement…"
          className={inputClasses}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Responsibilities"
          htmlFor="placement-responsibilities"
          hint="One per line."
        >
          <textarea
            id="placement-responsibilities"
            rows={4}
            value={values.responsibilities}
            onChange={(e) => set("responsibilities", e.target.value)}
            placeholder={"Build features with the team\nWrite basic tests"}
            className={inputClasses}
          />
        </Field>
        <Field label="Requirements" htmlFor="placement-requirements" hint="One per line.">
          <textarea
            id="placement-requirements"
            rows={4}
            value={values.requirements}
            onChange={(e) => set("requirements", e.target.value)}
            placeholder={"300-level or above\nA laptop you can work from"}
            className={inputClasses}
          />
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="State" htmlFor="placement-state" error={errors.state}>
          <select
            id="placement-state"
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
        <Field label="City" htmlFor="placement-city" error={errors.city}>
          <input
            id="placement-city"
            type="text"
            required
            value={values.city}
            onChange={(e) => set("city", e.target.value)}
            placeholder="e.g. Lokoja"
            className={inputClasses}
          />
        </Field>
        <Field label="Work mode" htmlFor="placement-work-mode">
          <select
            id="placement-work-mode"
            value={values.workMode}
            onChange={(e) => set("workMode", e.target.value as WorkMode)}
            className={inputClasses}
          >
            <option value="onsite">On-site</option>
            <option value="hybrid">Hybrid</option>
            <option value="remote">Remote</option>
          </select>
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Slots" htmlFor="placement-slots" error={errors.slots}>
          <input
            id="placement-slots"
            type="number"
            min={1}
            required
            value={values.slots}
            onChange={(e) => set("slots", e.target.value)}
            className={inputClasses}
          />
        </Field>
        <Field
          label="Duration (months)"
          htmlFor="placement-duration"
          error={errors.durationMonths}
        >
          <input
            id="placement-duration"
            type="number"
            min={1}
            max={12}
            required
            value={values.durationMonths}
            onChange={(e) => set("durationMonths", e.target.value)}
            className={inputClasses}
          />
        </Field>
        <Field label="Start window" htmlFor="placement-start">
          <input
            id="placement-start"
            type="text"
            value={values.startWindow}
            onChange={(e) => set("startWindow", e.target.value)}
            placeholder="e.g. Feb – Mar 2027"
            className={inputClasses}
          />
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Stipend" htmlFor="placement-stipend-type">
          <select
            id="placement-stipend-type"
            value={values.stipendType}
            onChange={(e) => set("stipendType", e.target.value as StipendType)}
            className={inputClasses}
          >
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
            <option value="negotiable">Negotiable</option>
          </select>
        </Field>
        {values.stipendType === "paid" && (
          <Field
            label="Monthly stipend (₦)"
            htmlFor="placement-stipend-amount"
            error={errors.stipendAmount}
          >
            <input
              id="placement-stipend-amount"
              type="number"
              min={0}
              required
              value={values.stipendAmount}
              onChange={(e) => set("stipendAmount", e.target.value)}
              placeholder="50000"
              className={inputClasses}
            />
          </Field>
        )}
        <Field
          label="Application deadline"
          htmlFor="placement-deadline"
          hint="Required. The listing closes automatically after this date."
          error={errors.deadline}
        >
          <input
            id="placement-deadline"
            type="date"
            required
            value={values.deadline}
            onChange={(e) => set("deadline", e.target.value)}
            className={inputClasses}
          />
        </Field>
      </div>

      <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3">
        <label htmlFor="placement-attestation" className="flex items-start gap-3 text-sm text-neutral-800">
          <input
            id="placement-attestation"
            type="checkbox"
            checked={attested}
            onChange={(e) => setAttested(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-neutral-300 accent-emerald-800"
          />
          <span>
            We will not charge students any fee for this placement — no
            application, registration, training, or placement fee, at any stage.
          </span>
        </label>
        {errors.attested && (
          <p role="alert" className="mt-2 text-xs font-medium text-red-700">
            {errors.attested}
          </p>
        )}
      </div>

      {editingLive && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          This placement is live. Saving changes sends it back for admin review
          before it appears publicly again.
        </p>
      )}

      <FormError message={formError} />

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={savingAs !== null}
          className={primaryButtonClasses}
        >
          {savingAs === "pending_review"
            ? "Submitting…"
            : editingLive
              ? "Save and resubmit for review"
              : "Submit for review"}
        </button>
        <button
          type="button"
          disabled={savingAs !== null}
          onClick={() => void handleSave("draft")}
          className={secondaryButtonClasses}
        >
          {savingAs === "draft" ? "Saving draft…" : "Save as draft"}
        </button>
      </div>
      <p className="text-xs leading-5 text-neutral-500">
        Drafts are only visible to your company. Submitted placements go live
        after an admin approves them and your organisation is verified.
      </p>
    </form>
  );
}
