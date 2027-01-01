"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthNotConnectedNotice } from "@/components/auth-notice";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { ensureProfile } from "@/lib/profile";
import type { UserRole } from "@/lib/types";

type SignupRole = Extract<UserRole, "student" | "company">;

const inputClasses =
  "w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-base text-neutral-900 placeholder:text-neutral-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-100";
const labelClasses = "block text-sm font-medium text-neutral-800";

export default function SignupPage() {
  const router = useRouter();
  const [role, setRole] = useState<SignupRole>("student");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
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
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, role },
        // Confirmation links must return to this deployment, not the
        // Supabase Site URL default (localhost). The production URL must
        // also be listed under Supabase Auth -> Redirect URLs.
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });

    if (signUpError) {
      setSubmitting(false);
      setError(signUpError.message);
      return;
    }
    if (data.user && (data.user.identities?.length ?? 0) === 0) {
      // Repeated signup: Supabase returns success but sends no email when
      // the address already has a confirmed account (anti-enumeration).
      // Say so plainly instead of "check your email", which looks like a
      // mail failure. (Seen live 2027-01-01.)
      setSubmitting(false);
      setError(
        "This email is already registered. Log in instead — or use “Forgot password?” on the login page if you don't remember your password.",
      );
      return;
    }
    if (data.session && data.user) {
      // Create the profiles row now; the 0002 DB trigger also does this,
      // and login backstops the email-confirmation path.
      const { error: profileError } = await ensureProfile(supabase, data.user);
      setSubmitting(false);
      if (profileError) {
        setError(
          `Account created, but your profile could not be set up (${profileError}). Log in to finish setup.`,
        );
        return;
      }
      router.push(role === "company" ? "/company/dashboard" : "/dashboard");
    } else {
      setSubmitting(false);
      setAwaitingConfirmation(true);
      setNotice("Account created. Check your email to confirm your address, then log in.");
    }
  }

  async function handleResend() {
    const supabase = createBrowserSupabaseClient();
    if (!supabase || !email) return;
    setResending(true);
    setError(null);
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
      setNotice(`Confirmation email resent to ${email}. Check your inbox and spam folder.`);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-bold tracking-tight text-neutral-900">Create your account</h1>
      <p className="mt-2 text-base leading-7 text-neutral-600">
        Students apply and track placements. Companies post placements and review
        applicants after verification.
      </p>

      {!isSupabaseConfigured && (
        <div className="mt-6">
          <AuthNotConnectedNotice />
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <fieldset>
          <legend className={labelClasses}>I am signing up as</legend>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <RoleOption
              selected={role === "student"}
              onSelect={() => setRole("student")}
              title="Student"
              body="Find and track SIWES placements"
            />
            <RoleOption
              selected={role === "company"}
              onSelect={() => setRole("company")}
              title="Company"
              body="Post placements, review applicants"
            />
          </div>
        </fieldset>

        <div>
          <label htmlFor="full-name" className={labelClasses}>
            {role === "company" ? "Your full name (contact person)" : "Full name"}
          </label>
          <input
            id="full-name"
            type="text"
            autoComplete="name"
            required
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            placeholder="e.g. Adaeze Okafor"
            className={`${inputClasses} mt-1.5`}
          />
        </div>

        <div>
          <label htmlFor="email" className={labelClasses}>
            {role === "company" ? "Official work email" : "Email address"}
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
          {role === "company" && (
            <p className="mt-1.5 text-xs leading-5 text-neutral-500">
              Use your organisation&apos;s email domain — it speeds up verification.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="password" className={labelClasses}>
            Password
          </label>
          <input
            id="password"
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
          {submitting ? "Creating account…" : "Create account"}
        </button>

        {awaitingConfirmation && (
          <p className="text-center text-sm text-neutral-600">
            Didn&apos;t get the email?{" "}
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
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-emerald-800 hover:text-emerald-900">
            Log in
          </Link>
        </p>
        <p className="text-center text-xs leading-5 text-neutral-500">
          Students never pay for placement through this platform.
        </p>
      </form>
    </div>
  );
}

function RoleOption({
  selected,
  onSelect,
  title,
  body,
}: {
  selected: boolean;
  onSelect: () => void;
  title: string;
  body: string;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`rounded-xl border p-4 text-left transition-colors ${
        selected
          ? "border-emerald-700 bg-emerald-50 ring-1 ring-emerald-700"
          : "border-neutral-300 bg-white hover:border-neutral-400"
      }`}
    >
      <span className="block text-sm font-semibold text-neutral-900">{title}</span>
      <span className="mt-1 block text-xs leading-5 text-neutral-600">{body}</span>
    </button>
  );
}
