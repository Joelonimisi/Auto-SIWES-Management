/**
 * Shown on auth pages while Supabase is not connected yet (Week 1).
 * The forms below are fully wired to Supabase Auth — they start working as
 * soon as NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set.
 */
export function AuthNotConnectedNotice() {
  return (
    <div
      role="note"
      className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900"
    >
      <strong className="font-semibold">Accounts open soon.</strong> Sign-up is
      built but not switched on yet — it activates once the database is
      connected in Week 2. You can still browse placements in the meantime.
    </div>
  );
}
