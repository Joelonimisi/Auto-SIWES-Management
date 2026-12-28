"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AuthNotConnectedNotice } from "@/components/auth-notice";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

const inputClasses =
  "w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-base text-neutral-900 placeholder:text-neutral-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-100";
const labelClasses = "block text-sm font-medium text-neutral-800";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Accounts are not switched on in this build.");
      return;
    }

    setSubmitting(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        // The recovery link must return to this deployment. The production
        // URL (and localhost for dev) must also be listed under Supabase
        // Auth -> URL Configuration -> Redirect URLs, or Supabase falls
        // back to the Site URL and the link lands in the wrong place.
        redirectTo: `${window.location.origin}/reset-password`,
      },
    );
    setSubmitting(false);

    if (resetError) {
      const message = resetError.message.toLowerCase();
      // Anti-enumeration: never reveal whether an account exists for this
      // email. Only surface problems the user can act on without leaking
      // account existence — rate limits and network/config failures.
      if (message.includes("rate") || message.includes("too many")) {
        setError(
          "Too many reset emails requested. Wait a few minutes, then try again.",
        );
        return;
      }
      if (
        message.includes("fetch") ||
        message.includes("network") ||
        message.includes("redirect")
      ) {
        setError(
          "We could not send the reset email just now. Check your connection and try again.",
        );
        return;
      }
      // Any other error (including "user not found" style responses) falls
      // through to the same neutral success state below.
    }
    setSent(true);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
        Forgot your password?
      </h1>
      <p className="mt-2 text-base leading-7 text-neutral-600">
        Enter the email you signed up with and we will send you a link to set
        a new password.
      </p>

      {!isSupabaseConfigured && (
        <div className="mt-6">
          <AuthNotConnectedNotice />
        </div>
      )}

      {sent ? (
        <div className="mt-8 space-y-5">
          <p
            role="status"
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-900"
          >
            If an account exists for that email, a password reset link is on
            its way. Check your inbox and spam folder — the link expires
            after a short time, so use it soon. If it does not arrive in a
            few minutes, check you typed the email correctly and try again.
          </p>
          <p className="text-center text-sm text-neutral-600">
            Remembered it?{" "}
            <Link
              href="/login"
              className="font-semibold text-emerald-800 hover:text-emerald-900"
            >
              Log in
            </Link>
          </p>
        </div>
      ) : (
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

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-emerald-800 px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Sending…" : "Send reset link"}
          </button>

          <p className="text-center text-sm text-neutral-600">
            Remembered it?{" "}
            <Link
              href="/login"
              className="font-semibold text-emerald-800 hover:text-emerald-900"
            >
              Log in
            </Link>
          </p>
        </form>
      )}
    </div>
  );
}
