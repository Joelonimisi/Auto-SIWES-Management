import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "./config";

/**
 * Server-side Supabase client using the anon key (RLS applies).
 * Safe for public reads such as approved placements.
 * Returns null when Supabase env vars are not set yet.
 */
export function createServerSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
  });
}

/**
 * Service-role client — bypasses RLS. SERVER ONLY: never import this from a
 * Client Component, and never expose SUPABASE_SERVICE_ROLE_KEY to the browser.
 * Used for admin jobs (seeding, moderation, signed document URLs) from Week 2.
 * Returns null when the service-role key is not set.
 */
export function createServiceRoleClient(): SupabaseClient | null {
  if (typeof window !== "undefined") {
    throw new Error("createServiceRoleClient must never run in the browser.");
  }
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!supabaseUrl || !serviceRoleKey) return null;
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });
}
