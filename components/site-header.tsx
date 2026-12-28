"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { dashboardPathForRole, useAuth } from "@/lib/auth";
import { getUnreadNotificationCount } from "@/lib/student";
import { useEffect, useState } from "react";

const NAV_LINKS = [
  { href: "/placements", label: "Placements" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#for-companies", label: "For companies" },
  { href: "/#trust", label: "Trust & safety" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { loading, supabase, user, profile, signOut } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!supabase || !profile || profile.role === "admin") return;
    let cancelled = false;
    getUnreadNotificationCount(supabase, profile.id).then((count) => {
      if (!cancelled) setUnread(count);
    });
    return () => {
      cancelled = true;
    };
  }, [supabase, profile, pathname]);

  const notificationsHref =
    profile?.role === "company"
      ? "/company/notifications"
      : "/dashboard/notifications";
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleSignOut() {
    setMenuOpen(false);
    await signOut();
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="SIWES Placements home">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-800 text-sm font-bold text-white"
          >
            S
          </span>
          <span className="text-base font-semibold tracking-tight text-neutral-900">
            SIWES Placements
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-neutral-100 hover:text-neutral-900 ${
                pathname === link.href ? "text-emerald-800" : "text-neutral-600"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {!loading && user && profile ? (
            <>
              {profile.role !== "admin" && (
                <Link
                  href={notificationsHref}
                  className="rounded-md px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100"
                  aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
                >
                  Notifications
                  {unread > 0 && (
                    <span className="ml-1.5 rounded-full bg-emerald-800 px-1.5 py-0.5 text-[11px] font-bold text-white">
                      {unread}
                    </span>
                  )}
                </Link>
              )}
              <Link
                href={dashboardPathForRole(profile.role)}
                className="rounded-md px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100"
              >
                Dashboard
              </Link>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-800 transition-colors hover:bg-neutral-50"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-md px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="rounded-md bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-900"
              >
                Sign up
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-md p-2 text-neutral-700 hover:bg-neutral-100 md:hidden"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            {menuOpen ? (
              <>
                <path d="M6 6l12 12" />
                <path d="M18 6L6 18" />
              </>
            ) : (
              <>
                <path d="M4 7h16" />
                <path d="M4 12h16" />
                <path d="M4 17h16" />
              </>
            )}
          </svg>
        </button>
      </div>

      {menuOpen && (
        <nav className="border-t border-neutral-200 bg-white px-4 py-3 md:hidden" aria-label="Mobile">
          <ul className="space-y-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-md px-3 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            {!loading && user && profile && profile.role !== "admin" && (
              <li>
                <Link
                  href={notificationsHref}
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-md px-3 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
                >
                  Notifications
                  {unread > 0 && (
                    <span className="ml-1.5 rounded-full bg-emerald-800 px-1.5 py-0.5 text-[11px] font-bold text-white">
                      {unread}
                    </span>
                  )}
                </Link>
              </li>
            )}
            <li className="flex gap-2 pt-2">
              {!loading && user && profile ? (
                <>
                  <Link
                    href={dashboardPathForRole(profile.role)}
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-md bg-emerald-800 px-4 py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="flex-1 rounded-md border border-neutral-300 px-4 py-2.5 text-center text-sm font-medium text-neutral-800"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-md border border-neutral-300 px-4 py-2.5 text-center text-sm font-medium text-neutral-800"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-md bg-emerald-800 px-4 py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
