"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AccountSecuritySection } from "@/components/account-security";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  Field,
  FormError,
  FormNotice,
  NIGERIAN_STATES,
  inputClasses,
  primaryButtonClasses,
} from "@/components/form-fields";
import { RequireRole } from "@/components/require-role";
import { studentNavItems } from "@/components/student-nav";
import { useAuth } from "@/lib/auth";
import {
  getStudentProfile,
  listMyDocuments,
  profileCompleteness,
  saveStudentProfile,
} from "@/lib/student";

const LEVELS = ["100 level", "200 level", "300 level", "400 level", "500 level", "ND", "HND", "Other"];

export default function StudentProfilePage() {
  return (
    <RequireRole roles={["student", "admin"]}>
      <StudentProfileForm />
    </RequireRole>
  );
}

function StudentProfileForm() {
  const { supabase, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [percent, setPercent] = useState(0);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [school, setSchool] = useState("");
  const [course, setCourse] = useState("");
  const [level, setLevel] = useState("");
  const [skills, setSkills] = useState("");
  const [preferredStates, setPreferredStates] = useState<string[]>([]);
  const [preferredDuration, setPreferredDuration] = useState("");

  useEffect(() => {
    if (!supabase || !profile) return;
    let cancelled = false;
    (async () => {
      const [profileResult, documentsResult] = await Promise.all([
        getStudentProfile(supabase, profile.id),
        listMyDocuments(supabase, profile.id),
      ]);
      if (cancelled) return;
      setFullName(profileResult.profile?.full_name ?? profile.fullName);
      setPhone(profileResult.profile?.phone ?? "");
      setSchool(profileResult.student?.school ?? "");
      setCourse(profileResult.student?.course ?? "");
      setLevel(profileResult.student?.level ?? "");
      setSkills((profileResult.student?.skills ?? []).join(", "));
      setPreferredStates(profileResult.student?.preferred_states ?? []);
      setPreferredDuration(
        profileResult.student?.preferred_duration_months != null
          ? String(profileResult.student.preferred_duration_months)
          : "",
      );
      setPercent(
        profileCompleteness(profileResult.profile, profileResult.student, documentsResult.documents)
          .percent,
      );
      setError(profileResult.error);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase, profile]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase || !profile) return;
    setError(null);
    setNotice(null);
    if (!fullName.trim()) {
      setError("Your full name is required.");
      return;
    }
    const duration = preferredDuration ? Number(preferredDuration) : null;
    if (duration !== null && (!Number.isInteger(duration) || duration < 1 || duration > 12)) {
      setError("Preferred duration must be between 1 and 12 months.");
      return;
    }
    setSaving(true);
    const { error: saveError } = await saveStudentProfile(supabase, profile.id, {
      fullName,
      phone,
      school,
      course,
      level,
      skills: skills.split(",").map((s) => s.trim()).filter(Boolean),
      preferredStates,
      preferredDurationMonths: duration,
    });
    setSaving(false);
    if (saveError) {
      setError(saveError);
      return;
    }
    setNotice("Profile saved. Organisations you apply to will see these details.");
  }

  return (
    <DashboardShell
      title="Your profile"
      description="Organisations see this when you apply. School, course, and level are required before you can submit an application."
      navItems={studentNavItems("profile")}
    >
      {loading ? (
        <p role="status" className="text-sm text-neutral-500">
          Loading your profile…
        </p>
      ) : (
        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="max-w-2xl rounded-xl border border-neutral-200 bg-white p-6"
        >
          {percent >= 100 ? (
            <p className="text-sm text-neutral-600">
              Profile completeness:{" "}
              <strong className="font-semibold text-emerald-800">100%</strong> — complete.
              You&apos;re ready to{" "}
              <Link
                href="/placements"
                className="font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-900"
              >
                browse placements and apply
              </Link>
              .
            </p>
          ) : (
            <p className="text-sm text-neutral-600">
              Profile completeness:{" "}
              <strong className="font-semibold text-emerald-800">{percent}%</strong>{" "}
              (documents count too —{" "}
              <Link
                href="/dashboard/documents"
                className="font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-900"
              >
                open your document vault
              </Link>
              )
            </p>
          )}
          <div className="mt-4 space-y-3">
            <FormError message={error} />
            <FormNotice message={notice} />
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field label="Full name" htmlFor="full-name">
              <input id="full-name" value={fullName} onChange={(e) => setFullName(e.target.value)} required className={inputClasses} autoComplete="name" />
            </Field>
            <Field label="Phone (WhatsApp)" htmlFor="phone" hint="Organisations may call about interviews.">
              <input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClasses} autoComplete="tel" placeholder="0803 000 0000" />
            </Field>
            <Field label="School" htmlFor="school">
              <input id="school" value={school} onChange={(e) => setSchool(e.target.value)} className={inputClasses} placeholder="Federal University Lokoja" />
            </Field>
            <Field label="Course" htmlFor="course">
              <input id="course" value={course} onChange={(e) => setCourse(e.target.value)} className={inputClasses} placeholder="Computer Science" />
            </Field>
            <Field label="Level" htmlFor="level">
              <select id="level" value={level} onChange={(e) => setLevel(e.target.value)} className={inputClasses}>
                <option value="">Select level</option>
                {LEVELS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Preferred duration (months)" htmlFor="duration" hint="How long your SIWES placement should be, 1–12.">
              <input id="duration" type="number" min={1} max={12} value={preferredDuration} onChange={(e) => setPreferredDuration(e.target.value)} className={inputClasses} placeholder="6" />
            </Field>
          </div>

          <div className="mt-5">
            <Field label="Skills" htmlFor="skills" hint="Separate with commas, e.g. React, Python, Excel, AutoCAD.">
              <input id="skills" value={skills} onChange={(e) => setSkills(e.target.value)} className={inputClasses} />
            </Field>
          </div>

          <fieldset className="mt-6">
            <legend className="text-sm font-medium text-neutral-800">
              Preferred states
            </legend>
            <p className="mt-1 text-xs leading-5 text-neutral-500">
              Where you can realistically do your SIWES. Kogi and FCT first for most FUL students.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {NIGERIAN_STATES.map((state) => {
                const selected = preferredStates.includes(state);
                return (
                  <button
                    key={state}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setPreferredStates((current) =>
                        selected ? current.filter((s) => s !== state) : [...current, state],
                      )
                    }
                    className={`rounded-full px-3 py-1.5 text-sm font-medium ring-1 ring-inset transition-colors ${
                      selected
                        ? "bg-emerald-800 text-white ring-emerald-800"
                        : "bg-white text-neutral-700 ring-neutral-300 hover:bg-neutral-50"
                    }`}
                  >
                    {state}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <button type="submit" disabled={saving} className={`${primaryButtonClasses} mt-7`}>
            {saving ? "Saving…" : "Save profile"}
          </button>
        </form>
      )}
      {!loading && <AccountSecuritySection />}
    </DashboardShell>
  );
}
