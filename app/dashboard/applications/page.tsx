"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ApplicationStatusBadge, PaidTrainingBadge } from "@/components/badges";
import { ApplicationTimeline, TrackerProgress } from "@/components/application-tracker";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  FormError,
  FormNotice,
  dangerButtonClasses,
  primaryButtonClasses,
} from "@/components/form-fields";
import { RequireRole } from "@/components/require-role";
import { studentNavItems } from "@/components/student-nav";
import { useAuth } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import {
  listMyApplications,
  withdrawApplication,
  type ApplicationRecord,
} from "@/lib/student";

export default function ApplicationsPage() {
  return (
    <RequireRole roles={["student", "admin"]}>
      <Applications />
    </RequireRole>
  );
}

function Applications() {
  const { supabase, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase || !profile) return;
    const { applications: rows, error: loadError } = await listMyApplications(
      supabase,
      profile.id,
    );
    setApplications(rows);
    setError(loadError);
    setLoading(false);
  }, [supabase, profile]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!supabase || !profile) return;
      const { applications: rows, error: loadError } = await listMyApplications(
        supabase,
        profile.id,
      );
      if (cancelled) return;
      setApplications(rows);
      setError(loadError);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase, profile]);

  async function handleWithdraw(application: ApplicationRecord) {
    if (!supabase) return;
    const title = application.placement?.title ?? "this placement";
    if (
      !window.confirm(
        `Withdraw your application for "${title}"? This cannot be undone, and you cannot re-apply to the same placement.`,
      )
    ) {
      return;
    }
    setBusyId(application.id);
    setError(null);
    setNotice(null);
    const { error: withdrawError } = await withdrawApplication(supabase, application.id);
    setBusyId(null);
    if (withdrawError) {
      setError(withdrawError);
      return;
    }
    setNotice("Application withdrawn. The organisation has been notified.");
    await load();
  }

  return (
    <DashboardShell
      title="My applications"
      description="Every application and status change, in one timeline. Organisations update statuses here — you will also get a notification."
      navItems={studentNavItems("applications")}
    >
      <div className="space-y-3">
        <FormError message={error} />
        <FormNotice message={notice} />
      </div>

      {loading ? (
        <p role="status" className="mt-6 text-sm text-neutral-500">
          Loading applications…
        </p>
      ) : applications.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-neutral-300 bg-white p-6 text-center">
          <p className="text-sm leading-6 text-neutral-600">
            No applications yet. When you apply, the full status timeline
            (Applied → Under review → Shortlisted → Interview → Accepted)
            will show here.
          </p>
          <Link href="/placements" className={`${primaryButtonClasses} mt-4 inline-block`}>
            Browse placements
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {applications.map((application) => {
            const terminal = ["accepted", "rejected", "withdrawn"].includes(application.status);
            const expanded = expandedId === application.id;
            return (
              <article
                key={application.id}
                className="rounded-xl border border-neutral-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-neutral-900">
                      {application.placement ? (
                        <Link
                          href={`/placements/${application.placement.slug}`}
                          className="hover:text-emerald-800"
                        >
                          {application.placement.title}
                        </Link>
                      ) : (
                        "Placement"
                      )}
                    </h2>
                    <p className="mt-0.5 text-sm text-neutral-600">
                      {application.placement?.company?.name ?? ""}
                      {application.placement
                        ? ` · ${application.placement.city}, ${application.placement.state}`
                        : ""}{" "}
                      · Applied {formatDate(application.submitted_at.slice(0, 10))} ·{" "}
                      {application.documentIds.length} document
                      {application.documentIds.length === 1 ? "" : "s"} attached
                    </p>
                  </div>
                  <span className="flex flex-wrap items-center gap-2">
                    {application.placement && (
                      <PaidTrainingBadge
                        listingType={application.placement.listing_type}
                        trainingFeeAmount={application.placement.training_fee_amount}
                      />
                    )}
                    <ApplicationStatusBadge status={application.status} />
                  </span>
                </div>

                <TrackerProgress status={application.status} />

                {application.cover_note && (
                  <p className="mt-4 rounded-lg bg-neutral-50 px-4 py-3 text-sm leading-6 text-neutral-700">
                    <span className="font-medium text-neutral-900">Your cover note:</span>{" "}
                    {application.cover_note}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setExpandedId(expanded ? null : application.id)}
                    className="text-sm font-semibold text-emerald-800 hover:text-emerald-900"
                  >
                    {expanded ? "Hide timeline" : "View timeline"}
                  </button>
                  {!terminal && (
                    <button
                      type="button"
                      disabled={busyId === application.id}
                      onClick={() => void handleWithdraw(application)}
                      className={dangerButtonClasses}
                    >
                      {busyId === application.id ? "Withdrawing…" : "Withdraw application"}
                    </button>
                  )}
                </div>

                {expanded && (
                  <div className="mt-4 border-t border-neutral-100 pt-4">
                    <ApplicationTimeline events={application.events} />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}
