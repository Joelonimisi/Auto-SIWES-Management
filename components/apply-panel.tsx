"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApplicationStatusBadge } from "@/components/badges";
import { formatNaira } from "@/lib/format";
import {
  Field,
  FormError,
  FormNotice,
  inputClasses,
  primaryButtonClasses,
} from "@/components/form-fields";
import { SavePlacementButton } from "@/components/save-placement-button";
import { useAuth } from "@/lib/auth";
import {
  applyToPlacement,
  getMyApplicationForPlacement,
  getStudentProfile,
  hasProfileBasics,
  listMyDocuments,
  type DocumentRecord,
} from "@/lib/student";
import { DOCUMENT_TYPE_LABELS, type ApplicationStatus, type Placement } from "@/lib/types";

/**
 * Apply box on the placement detail page.
 * Rules: sample listings are never appliable; students need profile basics
 * (school/course/level) and must attach a CV; the school placement letter
 * is recommended, not blocking (schools often issue it late).
 */
export function ApplyPanel({ placement }: { placement: Placement }) {
  const { loading, supabase, profile } = useAuth();
  const [checking, setChecking] = useState(false);
  const [existing, setExisting] = useState<{ id: string; status: ApplicationStatus } | null>(null);
  const [profileReady, setProfileReady] = useState<boolean | null>(null);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [coverNote, setCoverNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isStudent = profile?.role === "student";
  const closed =
    placement.status !== "approved" ||
    placement.deadline < new Date().toISOString().slice(0, 10);

  useEffect(() => {
    if (!supabase || !profile || !isStudent || placement.isSample) return;
    let cancelled = false;
    (async () => {
      setChecking(true);
      const [applicationResult, profileResult, documentsResult] = await Promise.all([
        getMyApplicationForPlacement(supabase, profile.id, placement.id),
        getStudentProfile(supabase, profile.id),
        listMyDocuments(supabase, profile.id),
      ]);
      if (cancelled) return;
      setExisting(applicationResult.application);
      setProfileReady(hasProfileBasics(profileResult.student));
      setDocuments(documentsResult.documents);
      // Pre-select the newest CV and placement letter.
      const preselected = new Set<string>();
      for (const type of ["cv", "placement_letter"] as const) {
        const newest = documentsResult.documents.find((d) => d.doc_type === type);
        if (newest) preselected.add(newest.id);
      }
      setSelected(preselected);
      setChecking(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase, profile, isStudent, placement.id, placement.isSample]);

  if (placement.isSample) {
    return (
      <div className="mt-6">
        <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
          <strong className="font-semibold">Sample listing.</strong> This
          placement is fictional, so applications are not accepted for it.
          Real verified listings will replace samples before launch.
        </p>
        <div className="mt-4">
          <SavePlacementButton
            placementId={placement.id}
            placementSlug={placement.slug}
            variant="detail"
          />
        </div>
      </div>
    );
  }

  if (closed) {
    return (
      <p className="mt-6 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm leading-6 text-neutral-700">
        Applications for this placement are closed.
      </p>
    );
  }

  if (loading) {
    return (
      <p role="status" className="mt-6 text-sm text-neutral-500">
        Checking your account…
      </p>
    );
  }

  if (!profile) {
    return (
      <div className="mt-6">
        <Link
          href={`/signup?next=${encodeURIComponent(`/placements/${placement.slug}`)}`}
          className="block rounded-lg bg-emerald-800 px-5 py-3 text-center text-base font-semibold text-white transition-colors hover:bg-emerald-900"
        >
          Create a student account to apply
        </Link>
        <p className="mt-3 text-center text-xs leading-5 text-neutral-500">
          Already have an account?{" "}
          <Link
            href={`/login?next=${encodeURIComponent(`/placements/${placement.slug}`)}`}
            className="font-semibold text-emerald-800 hover:text-emerald-900"
          >
            Log in
          </Link>
        </p>
      </div>
    );
  }

  if (!isStudent) {
    return (
      <p className="mt-6 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm leading-6 text-neutral-700">
        You are signed in as a {profile.role} account. Only student accounts
        can apply for placements.
      </p>
    );
  }

  if (checking) {
    return (
      <p role="status" className="mt-6 text-sm text-neutral-500">
        Loading your documents…
      </p>
    );
  }

  if (existing) {
    return (
      <div className="mt-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-neutral-800">You applied to this placement</p>
          <ApplicationStatusBadge status={existing.status} />
        </div>
        <Link
          href="/dashboard/applications"
          className="mt-4 block rounded-lg bg-emerald-800 px-5 py-3 text-center text-base font-semibold text-white transition-colors hover:bg-emerald-900"
        >
          Track your application
        </Link>
        <div className="mt-3">
          <SavePlacementButton
            placementId={placement.id}
            placementSlug={placement.slug}
            variant="detail"
          />
        </div>
      </div>
    );
  }

  const hasCvSelected = documents.some(
    (d) => selected.has(d.id) && d.doc_type === "cv",
  );
  const hasLetter = documents.some((d) => d.doc_type === "placement_letter");

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase || !profile) return;
    setError(null);
    setNotice(null);
    if (!hasCvSelected) {
      setError("Attach your CV to apply. Upload one in your document vault first if needed.");
      return;
    }
    setSubmitting(true);
    const { applicationId, error: applyError } = await applyToPlacement(
      supabase,
      profile.id,
      placement,
      coverNote,
      [...selected],
    );
    setSubmitting(false);
    if (applyError && !applicationId) {
      setError(applyError);
      return;
    }
    if (applyError) setError(applyError);
    setNotice(
      "Application submitted. The organisation has been notified — track every status change from your dashboard.",
    );
    setExisting({ id: applicationId ?? "", status: "applied" });
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="mt-6">
      <h3 className="text-base font-semibold text-neutral-900">
        {placement.listingType === "training"
          ? "Apply for this training"
          : "Apply for this placement"}
      </h3>

      {placement.listingType === "training" && (
        <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
          <strong className="font-semibold">Paid training.</strong> If
          accepted, you pay the organisation{" "}
          {placement.trainingFeeAmount != null
            ? formatNaira(placement.trainingFeeAmount)
            : "the stated fee"}{" "}
          in total — directly to them, not through SIWES Manager. Never pay
          more than the stated fee.
        </p>
      )}

      <div className="mt-4 space-y-3">
        <FormError message={error} />
        <FormNotice message={notice} />
      </div>

      {profileReady === false && (
        <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
          Complete your profile basics first (school, course, level) so the
          organisation knows who is applying.{" "}
          <Link href="/dashboard/profile" className="font-semibold underline">
            Complete your profile →
          </Link>
        </p>
      )}

      <fieldset className="mt-5" disabled={profileReady === false}>
        <legend className="text-sm font-medium text-neutral-800">
          Documents to attach
        </legend>
        {documents.length === 0 ? (
          <p className="mt-2 text-sm leading-6 text-neutral-600">
            Your document vault is empty.{" "}
            <Link href="/dashboard/documents" className="font-semibold text-emerald-800 hover:text-emerald-900">
              Upload your CV
            </Link>{" "}
            first — a CV is required to apply.
          </p>
        ) : (
          <ul className="mt-2 space-y-2">
            {documents.map((document) => (
              <li key={document.id}>
                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-neutral-200 px-3 py-2.5 text-sm hover:bg-neutral-50">
                  <input
                    type="checkbox"
                    checked={selected.has(document.id)}
                    onChange={(event) => {
                      setSelected((current) => {
                        const next = new Set(current);
                        if (event.target.checked) next.add(document.id);
                        else next.delete(document.id);
                        return next;
                      });
                    }}
                    className="mt-0.5 h-4 w-4 accent-emerald-800"
                  />
                  <span className="min-w-0">
                    <span className="block font-medium text-neutral-900">
                      {DOCUMENT_TYPE_LABELS[document.doc_type]}
                      {document.doc_type === "cv" && (
                        <span className="ml-1.5 text-xs font-semibold text-red-700">required</span>
                      )}
                    </span>
                    <span className="block truncate text-xs text-neutral-500">
                      {document.file_name}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
        {!hasLetter && documents.length > 0 && (
          <p className="mt-2 text-xs leading-5 text-neutral-500">
            Tip: organisations usually ask for your school placement /
            introduction letter. You can apply now and the letter is
            recommended —{" "}
            <Link href="/dashboard/documents" className="font-semibold text-emerald-800 hover:text-emerald-900">
              upload it in your vault
            </Link>
            .
          </p>
        )}

        <div className="mt-5">
          <Field
            label="Cover note (optional)"
            htmlFor="cover-note"
            hint="Two or three sentences: your course, what you want to learn, when you can start."
          >
            <textarea
              id="cover-note"
              value={coverNote}
              onChange={(event) => setCoverNote(event.target.value)}
              rows={4}
              maxLength={1000}
              className={inputClasses}
              placeholder="I am a 300-level Computer Science student at Federal University Lokoja…"
            />
          </Field>
        </div>

        <button
          type="submit"
          disabled={submitting || !hasCvSelected}
          className={`${primaryButtonClasses} mt-5 w-full py-3 text-base`}
        >
          {submitting ? "Submitting…" : "Submit application"}
        </button>
        {!hasCvSelected && documents.length > 0 && (
          <p className="mt-2 text-center text-xs text-neutral-500">
            Select your CV above to submit.
          </p>
        )}
      </fieldset>

      <div className="mt-3">
        <SavePlacementButton
          placementId={placement.id}
          placementSlug={placement.slug}
          variant="detail"
        />
      </div>
    </form>
  );
}
