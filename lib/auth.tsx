"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { ensureProfile } from "./profile";
import { createBrowserSupabaseClient } from "./supabase/client";
import { isSupabaseConfigured } from "./supabase/config";
import type { UserRole } from "./types";

/**
 * Client-side auth state for the student / company / admin areas.
 *
 * Sessions live in localStorage (supabase-js default) and every
 * authenticated query runs from the browser under RLS, so @supabase/ssr
 * (cookie sessions for Server Components) is not needed yet: the only
 * server-rendered data is the public placements list, which uses the anon
 * key. Route guards are therefore client-side (components/require-role.tsx)
 * — they control UX, while RLS + guard triggers are the actual security
 * boundary. Revisit if authenticated data ever needs server rendering.
 */

export interface AuthProfile {
  id: string;
  role: UserRole;
  fullName: string;
}

interface AuthState {
  /** True until the initial session + profile lookup settles. */
  loading: boolean;
  configured: boolean;
  supabase: SupabaseClient | null;
  user: User | null;
  profile: AuthProfile | null;
  profileError: string | null;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const supabase = useMemo(() => createBrowserSupabaseClient(), []);
  const [loading, setLoading] = useState(() => supabase !== null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;

    async function loadProfile(nextUser: User | null) {
      if (!nextUser) {
        if (!cancelled) {
          setProfile(null);
          setProfileError(null);
          setLoading(false);
        }
        return;
      }
      const { role, error } = await ensureProfile(supabase!, nextUser);
      if (cancelled) return;
      if (error) {
        setProfile(null);
        setProfileError(error);
      } else {
        // ensureProfile returns the role; fetch the display name too.
        const { data } = await supabase!
          .from("profiles")
          .select("full_name")
          .eq("id", nextUser.id)
          .maybeSingle();
        if (cancelled) return;
        setProfile({
          id: nextUser.id,
          role,
          fullName:
            data?.full_name ??
            (typeof nextUser.user_metadata?.full_name === "string"
              ? nextUser.user_metadata.full_name
              : nextUser.email ?? "SIWES user"),
        });
        setProfileError(null);
      }
      setLoading(false);
    }

    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      setUser(data.session?.user ?? null);
      void loadProfile(data.session?.user ?? null);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
        void loadProfile(session?.user ?? null);
      },
    );
    return () => {
      cancelled = true;
      subscription.subscription.unsubscribe();
    };
  }, [supabase]);

  const value: AuthState = {
    loading,
    configured: isSupabaseConfigured,
    supabase,
    user,
    profile,
    profileError,
    signOut: async () => {
      await supabase?.auth.signOut();
      setUser(null);
      setProfile(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>.");
  return context;
}

/** Where each role lands after login. */
export function dashboardPathForRole(role: UserRole): string {
  if (role === "admin") return "/admin";
  if (role === "company") return "/company/dashboard";
  return "/dashboard";
}
