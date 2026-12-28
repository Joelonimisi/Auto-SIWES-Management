import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { UserRole } from "./types";

/**
 * Ensure a public.profiles row exists for a signed-in user and return its
 * role.
 *
 * 0001_init.sql has no auth trigger creating profile rows, so signup alone
 * (metadata only) left users without a profile — every RLS feature and the
 * admin-promotion SQL depend on that row. This runs on signup (when a
 * session is issued immediately) and on every login (covers the
 * email-confirmation flow, where no session exists at signup).
 * supabase/migrations/0002_auth_profile_trigger.sql adds the proper
 * database trigger; this stays as a harmless backstop (insert is skipped
 * when the row already exists).
 *
 * Role comes from signup metadata, whitelisted to student/company — the
 * guard trigger in 0001 rejects self-created admin profiles regardless.
 */
export async function ensureProfile(
  supabase: SupabaseClient,
  user: User,
): Promise<{ role: UserRole; error: string | null }> {
  const metadataRole = user.user_metadata?.role;
  const fallbackRole: UserRole =
    metadataRole === "company" ? "company" : "student";

  const { data: existing, error: readError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (readError) return { role: fallbackRole, error: readError.message };
  if (existing) return { role: existing.role as UserRole, error: null };

  const fullName =
    (typeof user.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name.trim()) ||
    user.email?.split("@")[0] ||
    "SIWES user";

  const { error: insertError } = await supabase.from("profiles").insert({
    id: user.id,
    role: fallbackRole,
    full_name: fullName,
  });
  // 23505 = unique violation: the row appeared between read and insert
  // (e.g. the 0002 trigger). That is success, not an error.
  if (insertError && insertError.code !== "23505") {
    return { role: fallbackRole, error: insertError.message };
  }
  return { role: fallbackRole, error: null };
}
