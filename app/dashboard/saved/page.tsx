"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { FormError, primaryButtonClasses } from "@/components/form-fields";
import { PlacementCard } from "@/components/placement-card";
import { RequireRole } from "@/components/require-role";
import { studentNavItems } from "@/components/student-nav";
import { useAuth } from "@/lib/auth";
import { listSavedPlacements } from "@/lib/student";
import type { Placement } from "@/lib/types";

export default function SavedPlacementsPage() {
  return (
    <RequireRole roles={["student", "admin"]}>
      <SavedPlacements />
    </RequireRole>
  );
}

function SavedPlacements() {
  const { supabase, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase || !profile) return;
    let cancelled = false;
    (async () => {
      const { placements: rows, error: loadError } = await listSavedPlacements(
        supabase,
        profile.id,
      );
      if (cancelled) return;
      setPlacements(rows);
      setError(loadError);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase, profile]);

  return (
    <DashboardShell
      title="Saved placements"
      description="Placements you bookmarked, soonest deadline first. Unsave from any card."
      navItems={studentNavItems("saved")}
    >
      <FormError message={error} />
      {loading ? (
        <p role="status" className="mt-6 text-sm text-neutral-500">
          Loading saved placements…
        </p>
      ) : placements.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-neutral-300 bg-white p-6 text-center">
          <p className="text-sm leading-6 text-neutral-600">
            Nothing saved yet. Tap “Save placement” on any listing to keep it here.
          </p>
          <Link href="/placements" className={`${primaryButtonClasses} mt-4 inline-block`}>
            Browse placements
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {placements.map((placement) => (
            <PlacementCard key={placement.id} placement={placement} />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
