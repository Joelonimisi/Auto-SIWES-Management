"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthNotConnectedNotice } from "@/components/auth-notice";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { ensureProfile } from "@/lib/profile";

const inputClasses =
  "w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-base text-neutral-900 placeholder:text-neutral-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-100";
const labelClasses = "block text-sm font-medium text-neutral-800";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [resending, setResending] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setNotice("Accounts are not switched on in this build.");
      return;
    }

    setSubmitting(true);
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError || !data.user) {
      setSubmitting(false);
      const message = signInError?.message ?? "Login failed. Please try again.";
      if (message.toLowerCase().includes("email not confirmed")) {
        setNeedsConfirmation(true);
        setError(
          "Your email address is not confirmed yet. Tap the link in the confirmation email, or resend it below.",
        );
      } else if (message.toLowerCase().includes("invalid login credentials")) {
        setError("That email and password do not match an account. Check both and try again.");
      } else {
        setError(message);
      }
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
    // Honour ?next= from the route guard, internal paths only.
    if (nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")) {
      router.push(nextPath);
    } else if (role === "company") router.push("/company/dashboard");
    else if (role === "admin") router.push("/admin");
    else router.push("/dashboard");
  }

  async function handleResend() {
    const supabase = createBrowserSupabaseClient();
    if (!supabase || !email) return;
    setResending(true);
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${window.location.origin}/login` },
    });
    setResending(false);
    if (resendError) {
      setError(
        resendError.message.toLowerCase().includes("rate")
          ? "Too many emails sent. Wait a minute, then try again."
          : resendError.message,
      );
    } else {
      setError(null);
      setNotice(`Confirmation email resent to ${email}. Check your inbox and spam folder.`);
    }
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
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor="password" className={labelClasses}>
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-sm font-semibold text-emerald-800 hover:text-emerald-900"
            >
              Forgot password?
            </Link>
          </div>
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

        {needsConfirmation && (
          <p className="text-center text-sm text-neutral-600">
            <button
              type="button"
              disabled={resending}
              onClick={() => void handleResend()}
              className="font-semibold text-emerald-800 hover:text-emerald-900 disabled:opacity-60"
            >
              {resending ? "Resending…" : "Resend confirmation email"}
            </button>
          </p>
        )}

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
