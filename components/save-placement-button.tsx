"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { setPlacementSaved } from "@/lib/student";

/** Save/unsave toggle for placement cards and the detail page. */
export function SavePlacementButton({
  placementId,
  placementSlug,
  variant = "card",
}: {
  placementId: string;
  placementSlug: string;
  variant?: "card" | "detail";
}) {
  const { loading, supabase, profile } = useAuth();
  const [saved, setSaved] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isStudent = profile?.role === "student";

  useEffect(() => {
    if (!supabase || !profile || !isStudent) return;
    let cancelled = false;
    supabase
      .from("saved_placements")
      .select("placement_id")
      .eq("student_id", profile.id)
      .eq("placement_id", placementId)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setSaved(Boolean(data));
      });
    return () => {
      cancelled = true;
    };
  }, [supabase, profile, isStudent, placementId]);

  const classes =
    variant === "detail"
      ? "block w-full rounded-lg border border-neutral-300 bg-white px-5 py-3 text-center text-base font-semibold text-neutral-800 transition-colors hover:bg-neutral-50 disabled:opacity-60"
      : "text-sm font-semibold text-neutral-600 hover:text-emerald-800 disabled:opacity-60";

  if (loading) return null;

  if (!profile) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent(`/placements/${placementSlug}`)}`}
        className={classes}
      >
        Log in to save
      </Link>
    );
  }
  if (!isStudent) return null;

  async function toggle() {
    if (!supabase || !profile || saved === null) return;
    setBusy(true);
    setError(null);
    const next = !saved;
    const { error: saveError } = await setPlacementSaved(
      supabase,
      profile.id,
      placementId,
      next,
    );
    setBusy(false);
    if (saveError) {
      setError(saveError);
      return;
    }
    setSaved(next);
  }

  return (
    <span className={variant === "detail" ? "block" : "inline-block"}>
      <button
        type="button"
        disabled={busy || saved === null}
        aria-pressed={saved ?? undefined}
        onClick={() => void toggle()}
        className={classes}
      >
        {saved === null ? "…" : saved ? "★ Saved" : "☆ Save placement"}
      </button>
      {error && (
        <span role="alert" className="mt-1 block text-xs font-medium text-red-700">
          {error}
        </span>
      )}
    </span>
  );
}
