"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthNotConnectedNotice } from "@/components/auth-notice";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { ensureProfile } from "@/lib/profile";

const inputClasses =
  "w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-base text-neutral-900 placeholder:text-neutral-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-100";
const labelClasses = "block text-sm font-medium text-neutral-800";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setNotice(
        "Accounts are not switched on yet. This form activates once the database is connected (Week 2).",
      );
      return;
    }

    setSubmitting(true);
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError || !data.user) {
      setSubmitting(false);
      setError(signInError?.message ?? "Login failed. Please try again.");
      return;
    }
    // Make sure the profiles row exists (email-confirmation signups get
    // theirs here) and route by the role stored on it.
    const { role, error: profileError } = await ensureProfile(supabase, data.user);
    setSubmitting(false);
    if (profileError) {
      setError(
        `You are logged in, but your profile could not be loaded (${profileError}). Please try again.`,
      );
      return;
    }
    if (role === "company") router.push("/company/dashboard");
    else if (role === "admin") router.push("/admin");
    else router.push("/dashboard");
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-bold tracking-tight text-neutral-900">Log in</h1>
      <p className="mt-2 text-base leading-7 text-neutral-600">
        Welcome back. Log in to track your applications or manage your placements.
      </p>

      {!isSupabaseConfigured && (
        <div className="mt-6">
          <AuthNotConnectedNotice />
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <div>
          <label htmlFor="email" className={labelClasses}>
            Email address
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className={`${inputClasses} mt-1.5`}
          />
        </div>

        <div>
          <label htmlFor="password" className={labelClasses}>
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Your password"
            className={`${inputClasses} mt-1.5`}
          />
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-emerald-800 px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Logging in…" : "Log in"}
        </button>

        <p className="text-center text-sm text-neutral-600">
          New here?{" "}
          <Link href="/signup" className="font-semibold text-emerald-800 hover:text-emerald-900">
            Create an account
          </Link>
        </p>
      </form>
    </div>
  );
}
