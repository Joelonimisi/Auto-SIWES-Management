import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "./config";

let browserClient: SupabaseClient | null = null;

/**
 * Browser Supabase client (anon key, RLS applies).
 * Returns null when Supabase env vars are not set yet — callers must handle
 * the null case (Week 1 sample-data mode) instead of crashing.
 *
 * Week 2 note: when auth lands, swap this for @supabase/ssr so sessions are
 * stored in cookies and readable from Server Components.
 */
export function createBrowserSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!browserClient) {
    browserClient = createClient(supabaseUrl, supabaseAnonKey);
  }
  return browserClient;
}
