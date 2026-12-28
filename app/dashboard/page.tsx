"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApplicationStatusBadge } from "@/components/badges";
import { TrackerProgress } from "@/components/application-tracker";
import { DashboardShell } from "@/components/dashboard-shell";
import { FormError, primaryButtonClasses } from "@/components/form-fields";
import { RequireRole } from "@/components/require-role";
import { studentNavItems } from "@/components/student-nav";
import { useAuth } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import {
  getSavedPlacementIds,
  getStudentProfile,
  getUnreadNotificationCount,
  listMyApplications,
  listMyDocuments,
  profileCompleteness,
  type ApplicationRecord,
} from "@/lib/student";

export default function StudentDashboardPage() {
  return (
    <RequireRole roles={["student", "admin"]}>
      <StudentOverview />
    </RequireRole>
  );
}

function StudentOverview() {
  const { supabase, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [savedCount, setSavedCount] = useState(0);
  const [documentCount, setDocumentCount] = useState(0);
  const [unread, setUnread] = useState(0);
  const [completeness, setCompleteness] = useState<{ percent: number; missing: string[] }>({
    percent: 0,
    missing: [],
  });

  useEffect(() => {
    if (!supabase || !profile) return;
    let cancelled = false;
    (async () => {
      const [profileResult, documentsResult, applicationsResult, savedIds, unreadCount] =
        await Promise.all([
          getStudentProfile(supabase, profile.id),
          listMyDocuments(supabase, profile.id),
          listMyApplications(supabase, profile.id),
          getSavedPlacementIds(supabase, profile.id),
          getUnreadNotificationCount(supabase, profile.id),
        ]);
      if (cancelled) return;
      setApplications(applicationsResult.applications);
      setSavedCount(savedIds.size);
      setDocumentCount(documentsResult.documents.length);
      setUnread(unreadCount);
      setCompleteness(
        profileCompleteness(
          profileResult.profile,
          profileResult.student,
          documentsResult.documents,
        ),
      );
      setError(profileResult.error ?? documentsResult.error ?? applicationsResult.error);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase, profile]);

  const activeApplications = applications.filter(
    (a) => !["accepted", "rejected", "withdrawn"].includes(a.status),
  );

  return (
    <DashboardShell
      title={`Welcome${profile ? `, ${profile.fullName.split(" ")[0]}` : ""}`}
      description="Your applications, saved placements, and documents in one place."
      navItems={studentNavItems("overview")}
    >
      <FormError message={error} />

      {loading ? (
        <p role="status" className="mt-6 text-sm text-neutral-500">
          Loading your dashboard…
        </p>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Active applications" value={String(activeApplications.length)} href="/dashboard/applications" />
            <StatCard label="Saved placements" value={String(savedCount)} href="/dashboard/saved" />
            <StatCard label="Documents" value={String(documentCount)} href="/dashboard/documents" />
            <StatCard label="Unread notifications" value={String(unread)} href="/dashboard/notifications" />
          </div>

          <section className="mt-8 rounded-xl border border-neutral-200 bg-white p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-neutral-900">Profile completeness</h2>
              <span className="text-sm font-semibold text-emerald-800">{completeness.percent}%</span>
            </div>
            <div
              className="mt-3 h-2 overflow-hidden rounded-full bg-neutral-100"
              role="progressbar"
              aria-valuenow={completeness.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Profile completeness"
            >
              <div className="h-full rounded-full bg-emerald-700" style={{ width: `${completeness.percent}%` }} />
            </div>
            {completeness.missing.length > 0 ? (
              <p className="mt-3 text-sm leading-6 text-neutral-600">
                Still missing: {completeness.missing.join(", ")}.{" "}
                <Link href="/dashboard/profile" className="font-semibold text-emerald-800 hover:text-emerald-900">
                  Complete your profile →
                </Link>
              </p>
            ) : (
              <p className="mt-3 text-sm text-neutral-600">
                Your profile and documents are ready — you can apply in minutes.
              </p>
            )}
          </section>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-neutral-900">Recent applications</h2>
            <Link href="/placements" className={primaryButtonClasses}>
              Browse placements
            </Link>
          </div>

          {applications.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-neutral-300 bg-white p-6 text-center">
              <p className="text-sm leading-6 text-neutral-600">
                No applications yet. Complete your profile, upload your CV,
                then apply to a verified placement — it takes minutes, and
                students never pay for placement here.
              </p>
              <Link href="/placements" className={`${primaryButtonClasses} mt-4 inline-block`}>
                Find a placement
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {applications.slice(0, 3).map((application) => (
                <article key={application.id} className="rounded-xl border border-neutral-200 bg-white p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-neutral-900">
                        {application.placement?.title ?? "Placement"}
                      </h3>
                      <p className="mt-0.5 text-sm text-neutral-600">
                        {application.placement?.company?.name ?? ""} · Applied{" "}
                        {formatDate(application.submitted_at.slice(0, 10))}
                      </p>
                    </div>
                    <ApplicationStatusBadge status={application.status} />
                  </div>
                  <TrackerProgress status={application.status} />
                </article>
              ))}
              <p className="text-sm">
                <Link href="/dashboard/applications" className="font-semibold text-emerald-800 hover:text-emerald-900">
                  View all applications and timelines →
                </Link>
              </p>
            </div>
          )}
        </>
      )}
    </DashboardShell>
  );
}

function StatCard({ label, value, href }: { label: string; value: string; href: string }) {
  return (
    <Link href={href} className="rounded-xl border border-neutral-200 bg-white p-5 transition-shadow hover:shadow-sm">
      <p className="text-3xl font-bold tracking-tight text-neutral-900">{value}</p>
      <p className="mt-1 text-sm text-neutral-600">{label}</p>
    </Link>
  );
}
