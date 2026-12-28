"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { PlacementForm } from "@/components/placement-form";
import { RequireRole } from "@/components/require-role";
import { useAuth } from "@/lib/auth";
import {
  createPlacement,
  getMyCompany,
  type CompanyRecord,
} from "@/lib/company";

export default function NewPlacementPage() {
  return (
    <RequireRole roles={["company", "admin"]}>
      <NewPlacement />
    </RequireRole>
  );
}

function NewPlacement() {
  const { supabase, profile } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [company, setCompany] = useState<CompanyRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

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
    { label: "Post a placement", href: "/company/placements/new", active: true },
    { label: "Company profile", href: "/company/profile" },
    { label: "Applicants", comingIn: "Week 3" },
  ];

  return (
    <DashboardShell
      title="Post a placement"
      description="Describe the SIWES placement clearly: what the student will do, who should apply, and when applications close. Students never pay for placement on this platform."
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
            Register your organisation first — placements belong to a company
            profile.
          </p>
          <Link
            href="/company/dashboard"
            className="mt-3 inline-block font-semibold text-emerald-800 hover:text-emerald-900"
          >
            Register your organisation
          </Link>
        </div>
      ) : (
        <div className="max-w-3xl rounded-xl border border-neutral-200 bg-white p-6">
          <PlacementForm
            onSave={async (input, status) => {
              if (!supabase) return "You are not signed in.";
              const { error: createError } = await createPlacement(
                supabase,
                company,
                input,
                status,
              );
              if (createError) return createError;
              router.push("/company/dashboard");
              return null;
            }}
          />
        </div>
      )}
    </DashboardShell>
  );
}
