"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PlacementStatusBadge } from "@/components/badges";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  PlacementForm,
  placementToFormValues,
} from "@/components/placement-form";
import { RequireRole } from "@/components/require-role";
import { useAuth } from "@/lib/auth";
import {
  getMyCompany,
  getPlacementForEdit,
  updatePlacement,
  type PlacementRecord,
} from "@/lib/company";

export function EditPlacementClient({ placementId }: { placementId: string }) {
  return (
    <RequireRole roles={["company", "admin"]}>
      <EditPlacement placementId={placementId} />
    </RequireRole>
  );
}

function EditPlacement({ placementId }: { placementId: string }) {
  const { supabase, profile } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [placement, setPlacement] = useState<PlacementRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase || !profile || !placementId) return;
    let cancelled = false;
    (async () => {
      const [{ company }, { placement: found, error: loadError }] =
        await Promise.all([
          getMyCompany(supabase, profile.id),
          getPlacementForEdit(supabase, placementId),
        ]);
      if (cancelled) return;
      if (loadError) {
        setError(loadError);
      } else if (!found || (company && found.company_id !== company.id && profile.role !== "admin")) {
        // RLS already hides other companies' non-public placements; this
        // also covers editing a public listing that is not yours.
        setError("That placement does not exist or does not belong to your company.");
      } else {
        setPlacement(found);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase, profile, placementId]);

  const navItems = [
    { label: "Overview", href: "/company/dashboard" },
    { label: "Post a placement", href: "/company/placements/new" },
    { label: "Company profile", href: "/company/profile" },
    { label: "Applicants", comingIn: "Week 3" },
  ];

  return (
    <DashboardShell
      title="Edit placement"
      description="Update the listing details. Live placements return to admin review when saved."
      navItems={navItems}
    >
      {loading ? (
        <p role="status" className="text-sm text-neutral-500">Loading…</p>
      ) : error || !placement ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-6">
          <p role="alert" className="text-sm leading-6 text-neutral-600">
            {error ?? "Placement not found."}
          </p>
          <Link
            href="/company/dashboard"
            className="mt-3 inline-block font-semibold text-emerald-800 hover:text-emerald-900"
          >
            Back to your placements
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-6">
            <PlacementStatusBadge status={placement.status} />
          </div>
          <div className="max-w-3xl rounded-xl border border-neutral-200 bg-white p-6">
            <PlacementForm
              initial={placementToFormValues(placement)}
              currentStatus={placement.status}
              onSave={async (input, status) => {
                if (!supabase) return "You are not signed in.";
                const { error: updateError } = await updatePlacement(
                  supabase,
                  placement.id,
                  input,
                  status,
                );
                if (updateError) return updateError;
                router.push("/company/dashboard");
                return null;
              }}
            />
          </div>
        </>
      )}
    </DashboardShell>
  );
}
