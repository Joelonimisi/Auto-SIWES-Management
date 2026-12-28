"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { dashboardPathForRole, useAuth } from "@/lib/auth";
import type { UserRole } from "@/lib/types";
import { AuthNotConnectedNotice } from "./auth-notice";

/**
 * Client-side route guard for the authenticated areas.
 *
 * Unauthenticated visitors are sent to /login?next=<path>; signed-in users
 * with the wrong role get a clear message and a link to their own area.
 * This is UX only — RLS policies and guard triggers in the database are
 * what actually protect the data (sessions are in localStorage, so there
 * is no server-side session to check; see lib/auth.tsx).
 */
export function RequireRole({
  roles,
  children,
}: {
  roles: UserRole[];
  children: ReactNode;
}) {
  const { loading, configured, user, profile, profileError } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const unauthenticated = !loading && configured && !user;

  useEffect(() => {
    if (unauthenticated) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [unauthenticated, pathname, router]);

  if (!configured) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <AuthNotConnectedNotice />
      </div>
    );
  }

  if (loading || unauthenticated) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6" role="status">
        <p className="text-sm text-neutral-500">Checking your session…</p>
      </div>
    );
  }

  if (profileError || !profile) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Profile could not be loaded
        </h1>
        <p className="mt-2 text-sm leading-6 text-neutral-600">
          You are logged in, but your profile row could not be read
          {profileError ? ` (${profileError})` : ""}. Log out and back in, or
          contact the admin if it persists.
        </p>
      </div>
    );
  }

  if (!roles.includes(profile.role)) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          This area is for {roles.join(" / ")} accounts
        </h1>
        <p className="mt-2 text-sm leading-6 text-neutral-600">
          You are signed in as a {profile.role} account ({profile.fullName}).
        </p>
        <Link
          href={dashboardPathForRole(profile.role)}
          className="mt-5 inline-block rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900"
        >
          Go to your dashboard
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
