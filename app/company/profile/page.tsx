"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { VerificationStatusBadge } from "@/components/badges";
import { CompanyForm, companyToInput } from "@/components/company-form";
import { DashboardShell } from "@/components/dashboard-shell";
import { FormNotice } from "@/components/form-fields";
import { RequireRole } from "@/components/require-role";
import { useAuth } from "@/lib/auth";
import {
  getMyCompany,
  updateCompany,
  type CompanyRecord,
} from "@/lib/company";

export default function CompanyProfilePage() {
  return (
    <RequireRole roles={["company", "admin"]}>
      <CompanyProfile />
    </RequireRole>
  );
}

function CompanyProfile() {
  const { supabase, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [company, setCompany] = useState<CompanyRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase || !profile) return;
    let cancelled = false;
    getMyCompany(supabase, profile.id).then(({ company: mine, error: loadError }) => {
      if (cancelled) return;
      setCompany(mine);
      setError(loadError);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [supabase, profile]);

  const navItems = [
    { label: "Overview", href: "/company/dashboard" },
    { label: "Post a placement", href: "/company/placements/new" },
    { label: "Company profile", href: "/company/profile", active: true },
    { label: "Applicants", comingIn: "Week 3" },
  ];

  return (
    <DashboardShell
      title="Company profile"
      description="Keep your organisation details accurate — the admin uses them for verification, and students see the public parts on your listings. Verification status itself can only be changed by an admin."
      navItems={navItems}
    >
      {loading ? (
        <p role="status" className="text-sm text-neutral-500">Loading…</p>
      ) : error ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      ) : !company ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-6">
          <p className="text-sm leading-6 text-neutral-600">
            You have not registered an organisation yet.
          </p>
          <Link
            href="/company/dashboard"
            className="mt-3 inline-block font-semibold text-emerald-800 hover:text-emerald-900"
          >
            Register your organisation
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <VerificationStatusBadge status={company.verification_status} />
            {company.verified_at && (
              <span className="text-sm text-neutral-600">
                Verified {company.verified_at.slice(0, 10)}
              </span>
            )}
          </div>
          <div className="max-w-2xl rounded-xl border border-neutral-200 bg-white p-6">
            <CompanyForm
              initial={companyToInput(company)}
              submitLabel="Save profile"
              onSubmit={async (input) => {
                if (!supabase) return "You are not signed in.";
                const { error: updateError } = await updateCompany(
                  supabase,
                  company.id,
                  input,
                );
                if (updateError) return updateError;
                setNotice("Profile saved.");
                return null;
              }}
            />
          </div>
          <div className="mt-4 max-w-2xl">
            <FormNotice message={notice} />
          </div>
        </>
      )}
    </DashboardShell>
  );
}
