"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  PaidTrainingBadge,
  PlacementStatusBadge,
  VerificationStatusBadge,
} from "@/components/badges";
import { CompanyForm } from "@/components/company-form";
import { DashboardShell } from "@/components/dashboard-shell";
import { FormError, FormNotice, primaryButtonClasses } from "@/components/form-fields";
import { RequireRole } from "@/components/require-role";
import { companyNavItems } from "@/components/student-nav";
import { useAuth } from "@/lib/auth";
import {
  createCompany,
  getMyCompany,
  listCompanyPlacements,
  setPlacementStatus,
  type CompanyRecord,
  type PlacementRecord,
} from "@/lib/company";
import { formatDate } from "@/lib/format";

export default function CompanyDashboardPage() {
  return (
    <RequireRole roles={["company", "admin"]}>
      <CompanyDashboard />
    </RequireRole>
  );
}

function CompanyDashboard() {
  const { supabase, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [company, setCompany] = useState<CompanyRecord | null>(null);
  const [placements, setPlacements] = useState<PlacementRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchState = useCallback(async () => {
    if (!supabase || !profile) return null;
    const { company: mine, error: companyError } = await getMyCompany(
      supabase,
      profile.id,
    );
    if (companyError) return { company: null, placements: [], error: companyError };
    if (!mine) return { company: null, placements: [], error: null };
    const { placements: minePlacements, error: placementsError } =
      await listCompanyPlacements(supabase, mine.id);
    return {
      company: mine,
      placements: minePlacements,
      error: placementsError,
    };
  }, [supabase, profile]);

  const load = useCallback(async () => {
    const state = await fetchState();
    if (!state) return;
    setCompany(state.company);
    setPlacements(state.placements);
    if (state.error) setError(state.error);
    setLoading(false);
  }, [fetchState]);

  useEffect(() => {
    let cancelled = false;
    fetchState().then((state) => {
      if (cancelled || !state) return;
      setCompany(state.company);
      setPlacements(state.placements);
      if (state.error) setError(state.error);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchState]);

  async function handleTransition(
    placement: PlacementRecord,
    status: "pending_review" | "closed" | "draft",
    message: string,
  ) {
    if (!supabase) return;
    setBusyId(placement.id);
    setError(null);
    setNotice(null);
    const { error: transitionError } = await setPlacementStatus(
      supabase,
      placement.id,
      status,
    );
    setBusyId(null);
    if (transitionError) {
      setError(transitionError);
      return;
    }
    setNotice(message);
    await load();
  }

  const navItems = companyNavItems("overview");

  if (loading) {
    return (
      <DashboardShell
        title="Company dashboard"
        description="Loading your company…"
        navItems={navItems}
      >
        <p role="status" className="text-sm text-neutral-500">
          Loading…
        </p>
      </DashboardShell>
    );
  }

  if (!company) {
    return (
      <DashboardShell
        title="Register your organisation"
        description="One step before you can post placements: tell us about the organisation. An admin verifies it before any listing goes live — that is what makes the verified badge mean something. Students never pay for placement on this platform."
        navItems={navItems}
      >
        <div className="max-w-2xl rounded-xl border border-neutral-200 bg-white p-6">
          <CompanyForm
            submitLabel="Register organisation"
            onSubmit={async (input) => {
              if (!supabase || !profile) return "You are not signed in.";
              const { error: createError } = await createCompany(
                supabase,
                profile.id,
                input,
              );
              if (createError) return createError;
              setNotice(
                "Organisation registered. Verification is pending — you can draft placements now, and they go live once you are verified and an admin approves them.",
              );
              await load();
              return null;
            }}
          />
        </div>
        <div className="mt-4 max-w-2xl">
          <FormNotice message={notice} />
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title={company.name}
      description="Post placements, review applicants, and keep your organisation profile current."
      navItems={navItems}
    >
      <div className="flex flex-wrap items-center gap-3">
        <VerificationStatusBadge status={company.verification_status} />
        <span className="text-sm text-neutral-600">
          {[company.city, company.state].filter(Boolean).join(", ")}
        </span>
      </div>

      {company.verification_status === "pending" && (
        <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
          <strong className="font-semibold">Verification pending.</strong> An
          admin is checking your organisation. You can create and submit
          placements now; they only appear publicly after your organisation is
          verified and the placement is approved.
        </p>
      )}
      {company.verification_status === "rejected" && (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">
          <strong className="font-semibold">Verification was rejected.</strong>{" "}
          Check your organisation details are complete and accurate, update
          your profile, and email{" "}
          <a href="mailto:support@siwesmanager.cv" className="font-semibold underline underline-offset-2">
            support@siwesmanager.cv
          </a>{" "}
          to be reviewed again.
        </p>
      )}
      {company.verification_status === "suspended" && (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">
          <strong className="font-semibold">This organisation is suspended.</strong>{" "}
          Your placements are not visible publicly. Email{" "}
          <a href="mailto:support@siwesmanager.cv" className="font-semibold underline underline-offset-2">
            support@siwesmanager.cv
          </a>{" "}
          if you believe this is a mistake.
        </p>
      )}

      <div className="mt-6 space-y-3">
        <FormError message={error} />
        <FormNotice message={notice} />
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-neutral-900">Your placements</h2>
        <Link href="/company/placements/new" className={primaryButtonClasses}>
          Post a placement
        </Link>
      </div>

      {placements.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-neutral-300 bg-white p-6 text-center">
          <p className="text-sm leading-6 text-neutral-600">
            No placements yet. Post your first SIWES placement — save it as a
            draft or submit it straight for review.
          </p>
          <Link
            href="/company/placements/new"
            className={`${primaryButtonClasses} mt-4 inline-block`}
          >
            Post a placement
          </Link>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                <th scope="col" className="px-5 py-3 font-semibold">Placement</th>
                <th scope="col" className="px-5 py-3 font-semibold">Slots</th>
                <th scope="col" className="px-5 py-3 font-semibold">Deadline</th>
                <th scope="col" className="px-5 py-3 font-semibold">Status</th>
                <th scope="col" className="px-5 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {placements.map((placement) => (
                <tr key={placement.id} className="border-b border-neutral-100 last:border-0">
                  <td className="px-5 py-4">
                    <span className="font-medium text-neutral-900">{placement.title}</span>
                    {placement.listing_type === "training" && (
                      <span className="mt-1 block">
                        <PaidTrainingBadge
                          listingType={placement.listing_type}
                          trainingFeeAmount={placement.training_fee_amount}
                        />
                      </span>
                    )}
                    <span className="block text-xs text-neutral-500">
                      {placement.city}, {placement.state}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-neutral-700">{placement.slots}</td>
                  <td className="px-5 py-4 text-neutral-700">
                    {formatDate(placement.deadline)}
                    {placement.deadline <
                      new Date().toISOString().slice(0, 10) && (
                      <span className="block text-xs font-medium text-red-700">
                        Deadline passed
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <PlacementStatusBadge status={placement.status} />
                    {placement.status === "approved" &&
                      placement.deadline <
                        new Date().toISOString().slice(0, 10) && (
                        <span className="mt-1 block text-xs leading-4 text-neutral-600">
                          Expired — hidden from students, auto-closes
                          overnight. Edit the deadline and resubmit to reopen.
                        </span>
                      )}
                    {placement.status === "closed" &&
                      placement.deadline <
                        new Date().toISOString().slice(0, 10) && (
                        <span className="mt-1 block text-xs leading-4 text-neutral-600">
                          Closed after deadline. Edit to reopen with a new
                          deadline.
                        </span>
                      )}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      <Link
                        href={`/company/placements/${placement.id}/edit`}
                        className="font-semibold text-emerald-800 hover:text-emerald-900"
                      >
                        Edit
                      </Link>
                      <Link
                        href={`/company/placements/${placement.id}/applicants`}
                        className="font-semibold text-emerald-800 hover:text-emerald-900"
                      >
                        Applicants
                      </Link>
                      {(placement.status === "draft" ||
                        placement.status === "rejected") && (
                        <button
                          type="button"
                          disabled={busyId === placement.id}
                          onClick={() =>
                            void handleTransition(
                              placement,
                              "pending_review",
                              "Placement submitted for review.",
                            )
                          }
                          className="font-semibold text-emerald-800 hover:text-emerald-900 disabled:opacity-60"
                        >
                          Submit for review
                        </button>
                      )}
                      {placement.status === "pending_review" && (
                        <button
                          type="button"
                          disabled={busyId === placement.id}
                          onClick={() =>
                            void handleTransition(
                              placement,
                              "draft",
                              "Placement withdrawn to draft.",
                            )
                          }
                          className="font-semibold text-neutral-600 hover:text-neutral-900 disabled:opacity-60"
                        >
                          Withdraw
                        </button>
                      )}
                      {placement.status === "approved" && (
                        <button
                          type="button"
                          disabled={busyId === placement.id}
                          onClick={() =>
                            void handleTransition(
                              placement,
                              "closed",
                              "Placement closed. It is no longer public.",
                            )
                          }
                          className="font-semibold text-red-700 hover:text-red-900 disabled:opacity-60"
                        >
                          Close listing
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
