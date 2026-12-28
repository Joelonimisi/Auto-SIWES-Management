"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AuthNotConnectedNotice } from "@/components/auth-notice";
import { dashboardPathForRole, useAuth } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

const inputClasses =
  "w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-base text-neutral-900 placeholder:text-neutral-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-100";
const labelClasses = "block text-sm font-medium text-neutral-800";

/**
 * Password reset landing page.
 *
 * The browser client (lib/supabase/client.ts) uses supabase-js defaults:
 * implicit flow with detectSessionInUrl, so a recovery email link lands
 * here with tokens in the URL hash (#access_token=…&type=recovery) and the
 * client turns them into a session, firing PASSWORD_RECOVERY. Expired or
 * already-used links land with #error=…&error_code=otp_expired instead.
 * A ?code= (PKCE) link is also handled, in case the project auth settings
 * ever switch flow type.
 *
 * The same page doubles as change-password for a signed-in user who visits
 * directly (linked from the student/company profile pages): with a normal
 * session and no recovery tokens, it simply updates that account's
 * password and keeps the session. After a recovery reset the session is
 * signed out and the user logs in with the new password, so a leaked
 * recovery link cannot leave a live session behind.
 */

type PageState = "checking" | "ready" | "invalid" | "done";
type Mode = "recovery" | "signed-in";

export default function ResetPasswordPage() {
  const { profile } = useAuth();
  const [state, setState] = useState<PageState>(
    isSupabaseConfigured ? "checking" : "invalid",
  );
  const [mode, setMode] = useState<Mode>("recovery");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const settledRef = useRef(false);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return; // state already initialised to "invalid"

    let cancelled = false;

    const hashParams = new URLSearchParams(
      window.location.hash.replace(/^#/, ""),
    );
    const queryParams = new URLSearchParams(window.location.search);
    const linkError =
      hashParams.get("error") ?? queryParams.get("error");
    const isRecoveryLink =
      hashParams.get("type") === "recovery" ||
      queryParams.get("type") === "recovery";
    const code = queryParams.get("code");

    function markReady(nextMode: Mode) {
      if (cancelled || settledRef.current) return;
      settledRef.current = true;
      setMode(nextMode);
      setState("ready");
    }

    function markInvalid() {
      if (cancelled || settledRef.current) return;
      settledRef.current = true;
      setState("invalid");
    }

    // Expired / already-used / malformed recovery link. Show the invalid
    // state even if some other account happens to be signed in, so nobody
    // resets the wrong account by accident.
    if (linkError) {
      markInvalid();
      return;
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) {
        markReady("recovery");
      }
    });

    (async () => {
      if (code) {
        // PKCE-style link: exchange the code for a recovery session.
        const { data, error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(code);
        if (cancelled) return;
        if (!exchangeError && data.session) {
          markReady("recovery");
          return;
        }
        markInvalid();
        return;
      }

      // getSession() waits for supabase-js to parse any hash tokens, so a
      // valid recovery link has a session by the time this resolves.
      const { data } = await supabase.auth.getSession();
      if (cancelled || settledRef.current) return;
      if (data.session) {
        markReady(isRecoveryLink ? "recovery" : "signed-in");
      } else {
        // No session and no usable link tokens: direct visit while signed
        // out, or a link whose tokens were already consumed elsewhere.
        markInvalid();
      }
    })();

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The two passwords do not match. Type them again.");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Accounts are not switched on in this build.");
      return;
    }

    setSubmitting(true);
    const { error: updateError } = await supabase.auth.updateUser({
      password,
    });
    if (updateError) {
      setSubmitting(false);
      const message = updateError.message.toLowerCase();
      if (message.includes("different from the old")) {
        setError(
          "That is the same as your current password. Choose a new one.",
        );
      } else if (
        message.includes("session") ||
        message.includes("jwt") ||
        message.includes("expired")
      ) {
        settledRef.current = true;
        setState("invalid");
      } else {
        setError(updateError.message);
      }
      return;
    }

    if (mode === "recovery") {
      // End the recovery session; the user logs in with the new password.
      await supabase.auth.signOut();
    }
    setSubmitting(false);
    setState("done");
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
        {mode === "signed-in" && state === "ready"
          ? "Change your password"
          : "Set a new password"}
      </h1>
      <p className="mt-2 text-base leading-7 text-neutral-600">
        Choose a password of at least 8 characters that you do not use
        anywhere else.
      </p>

      {!isSupabaseConfigured && (
        <div className="mt-6">
          <AuthNotConnectedNotice />
        </div>
      )}

      {state === "checking" && (
        <p role="status" className="mt-8 text-sm text-neutral-500">
          Checking your reset link…
        </p>
      )}

      {state === "invalid" && (
        <div className="mt-8 space-y-5">
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800"
          >
            This password reset link is invalid or has expired. Reset links
            can only be used once and stop working after a short time.
            Request a fresh link and use the newest email you receive.
          </p>
          <Link
            href="/forgot-password"
            className="block w-full rounded-lg bg-emerald-800 px-5 py-3 text-center text-base font-semibold text-white transition-colors hover:bg-emerald-900"
          >
            Request a new reset link
          </Link>
          <p className="text-center text-sm text-neutral-600">
            Remembered your password?{" "}
            <Link
              href="/login"
              className="font-semibold text-emerald-800 hover:text-emerald-900"
            >
              Log in
            </Link>
          </p>
        </div>
      )}

      {state === "done" && (
        <div className="mt-8 space-y-5">
          <p
            role="status"
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-900"
          >
            Your password has been updated.
            {mode === "recovery"
              ? " Log in with your new password to continue."
              : ""}
          </p>
          <Link
            href={
              mode === "recovery"
                ? "/login"
                : profile
                  ? dashboardPathForRole(profile.role)
                  : "/dashboard"
            }
            className="block w-full rounded-lg bg-emerald-800 px-5 py-3 text-center text-base font-semibold text-white transition-colors hover:bg-emerald-900"
          >
            {mode === "recovery" ? "Log in" : "Back to your dashboard"}
          </Link>
        </div>
      )}

      {state === "ready" && (
        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label htmlFor="new-password" className={labelClasses}>
              New password
            </label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
              className={`${inputClasses} mt-1.5`}
            />
          </div>

          <div>
            <label htmlFor="confirm-password" className={labelClasses}>
              Confirm new password
            </label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Type it again"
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
            {submitting ? "Updating…" : "Update password"}
          </button>
        </form>
      )}
    </div>
  );
}
