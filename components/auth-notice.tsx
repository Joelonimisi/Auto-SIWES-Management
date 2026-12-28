/**
 * Shown when Supabase env vars are absent (offline/sample-data mode).
 * The forms are fully wired to Supabase Auth — they start working as soon
 * as NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set.
 */
export function AuthNotConnectedNotice() {
  return (
    <div
      role="note"
      className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900"
    >
      <strong className="font-semibold">Accounts are not switched on in this
      build.</strong> The database connection is not configured here, so
      sign-in is unavailable. You can still browse placements.
    </div>
  );
}
