/**
 * Supabase configuration.
 *
 * Week 1: the app must build and run with no .env file at all, using the
 * sample data in lib/seed-data.ts. Every helper therefore checks
 * `isSupabaseConfigured` and degrades gracefully (returns null) instead of
 * throwing when the keys are absent.
 */

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
