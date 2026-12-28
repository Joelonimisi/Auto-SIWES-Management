"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  FormError,
  inputClasses,
  primaryButtonClasses,
  secondaryButtonClasses,
} from "@/components/form-fields";
import { useAuth } from "@/lib/auth";
import { getMyOpenReport, submitReport } from "@/lib/reports";
import {
  REPORT_REASONS,
  type ReportReason,
  type ReportTargetType,
} from "@/lib/types";

/**
 * "Report this placement/company" — opens a native <dialog> (focus trap +
 * Escape handled by the browser) with reason categories. Signed-out users
 * are sent to login first; reports are never anonymous, so the admin can
 * follow up and one account cannot flood the queue (migration 0005).
 */
export function ReportButton({
  targetType,
  targetId,
  targetLabel,
}: {
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
}) {
  const { supabase, profile, loading } = useAuth();
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<ReportReason>("asked_for_fee");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [alreadyReported, setAlreadyReported] = useState(false);

  const noun = targetType === "placement" ? "placement" : "organisation";

  useEffect(() => {
    if (!supabase || !profile) return;
    let cancelled = false;
    getMyOpenReport(supabase, profile.id, targetType, targetId).then((exists) => {
      if (!cancelled) setAlreadyReported(exists);
    });
    return () => {
      cancelled = true;
    };
  }, [supabase, profile, targetType, targetId]);

  if (!loading && !profile) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent(pathname ?? "/placements")}`}
        className="text-sm font-semibold text-red-700 underline-offset-2 hover:underline"
      >
        Report this {noun}
      </Link>
    );
  }

  if (alreadyReported && !done) {
    return (
      <p role="status" className="text-sm text-neutral-600">
        You have an open report on this {noun}. The admin team will review it.
      </p>
    );
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase || !profile) return;
    setBusy(true);
    setError(null);
    const result = await submitReport(
      supabase,
      profile.id,
      targetType,
      targetId,
      reason,
      details,
    );
    setBusy(false);
    if (result.error) {
      setError(result.error);
      if (result.alreadyReported) setAlreadyReported(true);
      return;
    }
    setDone(true);
    setAlreadyReported(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="text-sm font-semibold text-red-700 underline-offset-2 hover:underline"
      >
        Report this {noun}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={`report-title-${targetId}`}
        className="inset-0 m-auto h-fit w-[min(92vw,32rem)] rounded-2xl border border-neutral-200 bg-white p-0 shadow-xl backdrop:bg-neutral-900/50"
      >
        <div className="max-h-[85vh] overflow-y-auto p-6">
          {done ? (
            <>
              <h2
                id={`report-title-${targetId}`}
                className="text-lg font-semibold text-neutral-900"
              >
                Report received
              </h2>
              <p className="mt-2 text-sm leading-6 text-neutral-700">
                Thank you. The admin team will review{" "}
                <strong>{targetLabel}</strong>. If anyone is asking you for
                money for a placement, do not pay — that is against the rules
                of this platform.
              </p>
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => dialogRef.current?.close()}
                  className={primaryButtonClasses}
                >
                  Done
                </button>
              </div>
            </>
          ) : (
            <form onSubmit={handleSubmit}>
              <h2
                id={`report-title-${targetId}`}
                className="text-lg font-semibold text-neutral-900"
              >
                Report {targetLabel}
              </h2>
              <p className="mt-1 text-sm leading-6 text-neutral-600">
                Reports go to the admin team, not to the organisation. Your
                name is attached so we can follow up if needed.
              </p>

              <fieldset className="mt-5">
                <legend className="text-sm font-medium text-neutral-800">
                  What is wrong?
                </legend>
                <div className="mt-2 space-y-2">
                  {REPORT_REASONS.map((option) => (
                    <label
                      key={option.value}
                      className={`flex cursor-pointer gap-3 rounded-lg border px-3.5 py-3 text-sm ${
                        reason === option.value
                          ? "border-emerald-700 bg-emerald-50"
                          : "border-neutral-300 bg-white hover:bg-neutral-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`report-reason-${targetId}`}
                        value={option.value}
                        checked={reason === option.value}
                        onChange={() => setReason(option.value)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-800"
                      />
                      <span>
                        <span className="font-medium text-neutral-900">
                          {option.label}
                        </span>
                        <span className="block text-xs leading-5 text-neutral-600">
                          {option.hint}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="mt-5 block text-sm font-medium text-neutral-800">
                Details (optional)
                <textarea
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  rows={4}
                  maxLength={2000}
                  placeholder="What happened? Dates, names, and exact wording help us act faster."
                  className={`${inputClasses} mt-1.5`}
                />
              </label>

              <div className="mt-4">
                <FormError message={error} />
              </div>

              <div className="mt-5 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={() => dialogRef.current?.close()}
                  className={secondaryButtonClasses}
                >
                  Cancel
                </button>
                <button type="submit" disabled={busy} className={primaryButtonClasses}>
                  {busy ? "Sending…" : "Send report"}
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
