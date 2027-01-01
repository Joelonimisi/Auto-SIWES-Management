"use client";

import { useCallback, useEffect, useState } from "react";
import {
  PaidTrainingBadge,
  PlacementStatusBadge,
  VerificationStatusBadge,
} from "@/components/badges";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  FormError,
  FormNotice,
  dangerButtonClasses,
  inputClasses,
  primaryButtonClasses,
} from "@/components/form-fields";
import { RequireRole } from "@/components/require-role";
import { useAuth } from "@/lib/auth";
import {
  adminSetCompanyVerification,
  adminSetPlacementStatus,
  getAdminOverview,
  type CompanyRecord,
  type PlacementRecord,
} from "@/lib/company";
import { formatDate, formatStipend } from "@/lib/format";
import {
  adminResolveReport,
  listOpenReports,
  type ReportAction,
  type ReportRecord,
} from "@/lib/reports";
import { REPORT_REASON_LABELS, type VerificationStatus } from "@/lib/types";

export default function AdminPage() {
  return (
    <RequireRole roles={["admin"]}>
      <AdminOverviewPage />
    </RequireRole>
  );
}

function AdminOverviewPage() {
  const { supabase, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [companies, setCompanies] = useState<CompanyRecord[]>([]);
  const [placements, setPlacements] = useState<PlacementRecord[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    if (!supabase) return;
    const [overview, reportsResult] = await Promise.all([
      getAdminOverview(supabase),
      listOpenReports(supabase),
    ]);
    setCompanies(overview.companies);
    setPlacements(overview.placements);
    setReports(reportsResult.reports);
    setError(overview.error ?? reportsResult.error);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    Promise.all([getAdminOverview(supabase), listOpenReports(supabase)]).then(
      ([overview, reportsResult]) => {
        if (cancelled) return;
        setCompanies(overview.companies);
        setPlacements(overview.placements);
        setReports(reportsResult.reports);
        setError(overview.error ?? reportsResult.error);
        setLoading(false);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  async function act(
    id: string,
    run: () => Promise<{ error: string | null; auditError: string | null }>,
    successMessage: string,
  ) {
    setBusyId(id);
    setError(null);
    setNotice(null);
    const { error: actionError, auditError } = await run();
    setBusyId(null);
    if (actionError) {
      setError(actionError);
      return;
    }
    setNotice(
      auditError
        ? `${successMessage} Warning: the audit log write failed (${auditError}).`
        : successMessage,
    );
    await load();
  }

  const pendingCompanies = companies.filter(
    (company) => company.verification_status === "pending",
  );
  const pendingPlacements = placements.filter(
    (placement) => placement.status === "pending_review",
  );
  const livePlacements = placements.filter(
    (placement) => placement.status === "approved",
  );
  const verifiedCompanies = companies.filter(
    (company) => company.verification_status === "verified",
  );

  const feeReports = reports.filter((report) => report.reason === "asked_for_fee");
  const samplePlacements = placements.filter((placement) =>
    placement.description.trimStart().startsWith("Sample listing."),
  );

  const stats = [
    { label: "Companies awaiting verification", count: pendingCompanies.length },
    { label: "Placements awaiting review", count: pendingPlacements.length },
    { label: "Open reports", count: reports.length },
    { label: "Verified companies", count: verifiedCompanies.length },
    { label: "Live placements", count: livePlacements.length },
    { label: "Total companies", count: companies.length },
  ];

  const navItems = [
    { label: "Overview", href: "/admin", active: true },
    { label: "Reports", href: "#reports" },
    { label: "Company approvals", href: "#company-approvals" },
    { label: "Placement approvals", href: "#placement-approvals" },
    { label: "All companies", href: "#all-companies" },
    { label: "All placements", href: "#all-placements" },
  ];

  return (
    <DashboardShell
      title="Admin"
      description="The trust desk: verify companies, approve placements, and watch the numbers. Every action below is written to the audit log."
      navItems={navItems}
    >
      <div className="space-y-3">
        <FormError message={error} />
        <FormNotice message={notice} />
      </div>

      {loading ? (
        <p role="status" className="mt-6 text-sm text-neutral-500">
          Loading queues…
        </p>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-neutral-200 bg-white p-5"
              >
                <p className="text-3xl font-bold text-neutral-900">{stat.count}</p>
                <p className="mt-1 text-sm leading-5 text-neutral-600">{stat.label}</p>
              </div>
            ))}
          </div>

          {samplePlacements.length > 0 && (
            <p
              role="alert"
              className="mt-6 rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm leading-6 text-amber-900"
            >
              <strong className="font-semibold">
                Sample data is still live.
              </strong>{" "}
              {samplePlacements.length} fictional sample listing
              {samplePlacements.length === 1 ? "" : "s"} still in the
              database. Remove them before public launch by running{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">
                supabase/remove_samples.sql
              </code>{" "}
              in the SQL editor (see LAUNCH.md).
            </p>
          )}

          <section id="reports" className="mt-10 scroll-mt-24">
            <h2 className="text-lg font-semibold text-neutral-900">
              Reports ({reports.length} open
              {feeReports.length > 0
                ? `, ${feeReports.length} fee-demand`
                : ""}
              )
            </h2>
            {reports.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-neutral-300 bg-white p-5 text-sm text-neutral-600">
                No open reports. Fee-demand reports appear here first when
                students report them.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {reports.map((report) => (
                  <ReportCard
                    key={report.id}
                    report={report}
                    busy={busyId === report.id}
                    note={reasons[report.id] ?? ""}
                    onNoteChange={(value) =>
                      setReasons((current) => ({ ...current, [report.id]: value }))
                    }
                    onResolve={(action, successMessage) =>
                      void act(
                        report.id,
                        () =>
                          adminResolveReport(
                            supabase!,
                            profile!.id,
                            report,
                            action,
                            reasons[report.id] ?? "",
                          ),
                        successMessage,
                      )
                    }
                  />
                ))}
              </div>
            )}
          </section>

          <section id="company-approvals" className="mt-10 scroll-mt-24">
            <h2 className="text-lg font-semibold text-neutral-900">
              Companies awaiting verification ({pendingCompanies.length})
            </h2>
            {pendingCompanies.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-neutral-300 bg-white p-5 text-sm text-neutral-600">
                Nothing waiting. New company registrations will appear here.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {pendingCompanies.map((company) => (
                  <article
                    key={company.id}
                    className="rounded-xl border border-neutral-200 bg-white p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-semibold text-neutral-900">
                          {company.name}
                        </h3>
                        <p className="mt-0.5 text-sm text-neutral-600">
                          {[
                            company.industry,
                            [company.city, company.state].filter(Boolean).join(", "),
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <VerificationStatusBadge status={company.verification_status} />
                    </div>
                    <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                      <Detail label="Official email" value={company.official_email} />
                      <Detail label="Website" value={company.website} />
                      <Detail label="Address" value={company.address} />
                      <Detail label="CAC number" value={company.cac_number} />
                      <Detail
                        label="Registered"
                        value={company.created_at.slice(0, 10)}
                      />
                      <Detail
                        label="Placements posted"
                        value={String(
                          placements.filter((p) => p.company_id === company.id).length,
                        )}
                      />
                    </dl>
                    <ReasonAndActions
                      reason={reasons[company.id] ?? ""}
                      onReasonChange={(value) =>
                        setReasons((current) => ({ ...current, [company.id]: value }))
                      }
                      busy={busyId === company.id}
                      approveLabel="Verify company"
                      rejectLabel="Reject"
                      onApprove={() =>
                        void act(
                          company.id,
                          () =>
                            adminSetCompanyVerification(
                              supabase!,
                              profile!.id,
                              company,
                              "verified",
                              reasons[company.id] ?? "",
                            ),
                          `${company.name} is now verified.`,
                        )
                      }
                      onReject={() =>
                        void act(
                          company.id,
                          () =>
                            adminSetCompanyVerification(
                              supabase!,
                              profile!.id,
                              company,
                              "rejected",
                              reasons[company.id] ?? "",
                            ),
                          `${company.name} verification rejected.`,
                        )
                      }
                    />
                  </article>
                ))}
              </div>
            )}
          </section>

          <section id="placement-approvals" className="mt-10 scroll-mt-24">
            <h2 className="text-lg font-semibold text-neutral-900">
              Placements awaiting review ({pendingPlacements.length})
            </h2>
            {pendingPlacements.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-neutral-300 bg-white p-5 text-sm text-neutral-600">
                Nothing waiting. Submitted placements will appear here.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {pendingPlacements.map((placement) => {
                  const companyVerified =
                    placement.company?.verification_status === "verified";
                  return (
                    <article
                      key={placement.id}
                      className="rounded-xl border border-neutral-200 bg-white p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-base font-semibold text-neutral-900">
                            {placement.title}
                          </h3>
                          <p className="mt-0.5 text-sm text-neutral-600">
                            {placement.company?.name ?? "Unknown company"} ·{" "}
                            {placement.city}, {placement.state}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <PaidTrainingBadge
                            listingType={placement.listing_type}
                            trainingFeeAmount={placement.training_fee_amount}
                          />
                          {placement.company && (
                            <VerificationStatusBadge
                              status={placement.company.verification_status}
                            />
                          )}
                          <PlacementStatusBadge status={placement.status} />
                        </div>
                      </div>
                      <p className="mt-3 text-sm leading-6 text-neutral-700">
                        {placement.description}
                      </p>
                      <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                        <Detail
                          label="Listing type"
                          value={
                            placement.listing_type === "training"
                              ? `Paid training${placement.training_fee_amount != null ? ` · ₦${placement.training_fee_amount.toLocaleString("en-NG")} total` : ""}`
                              : "Free placement"
                          }
                        />
                        <Detail label="Department" value={placement.department} />
                        <Detail
                          label="Courses"
                          value={placement.courses.join(", ") || null}
                        />
                        <Detail label="Slots" value={String(placement.slots)} />
                        <Detail
                          label="Duration"
                          value={`${placement.duration_months} months`}
                        />
                        <Detail label="Stipend" value={formatStipend({
                          stipendType: placement.stipend_type,
                          stipendAmount: placement.stipend_amount,
                        })} />
                        <Detail
                          label="Deadline"
                          value={formatDate(placement.deadline)}
                        />
                      </dl>
                      {placement.requirements.length > 0 && (
                        <div className="mt-3 text-sm text-neutral-700">
                          <span className="font-medium text-neutral-900">Requirements: </span>
                          {placement.requirements.join("; ")}
                        </div>
                      )}
                      {!companyVerified && (
                        <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                          This company is not verified yet — verify it above
                          before approving the placement. The database will
                          reject approval otherwise.
                        </p>
                      )}
                      <ReasonAndActions
                        reason={reasons[placement.id] ?? ""}
                        onReasonChange={(value) =>
                          setReasons((current) => ({
                            ...current,
                            [placement.id]: value,
                          }))
                        }
                        busy={busyId === placement.id}
                        approveLabel="Approve placement"
                        approveDisabled={!companyVerified}
                        rejectLabel="Reject"
                        onApprove={() =>
                          void act(
                            placement.id,
                            () =>
                              adminSetPlacementStatus(
                                supabase!,
                                profile!.id,
                                placement,
                                "approved",
                                reasons[placement.id] ?? "",
                              ),
                            `"${placement.title}" is now live.`,
                          )
                        }
                        onReject={() =>
                          void act(
                            placement.id,
                            () =>
                              adminSetPlacementStatus(
                                supabase!,
                                profile!.id,
                                placement,
                                "rejected",
                                reasons[placement.id] ?? "",
                              ),
                            `"${placement.title}" rejected.`,
                          )
                        }
                      />
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section id="all-companies" className="mt-10 scroll-mt-24">
            <h2 className="text-lg font-semibold text-neutral-900">
              All companies ({companies.length})
            </h2>
            <div className="mt-4 overflow-x-auto rounded-xl border border-neutral-200 bg-white">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                    <th scope="col" className="px-5 py-3 font-semibold">Company</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Location</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {companies.map((company) => (
                    <tr key={company.id} className="border-b border-neutral-100 last:border-0">
                      <td className="px-5 py-4 font-medium text-neutral-900">
                        {company.name}
                      </td>
                      <td className="px-5 py-4 text-neutral-700">
                        {[company.city, company.state].filter(Boolean).join(", ")}
                      </td>
                      <td className="px-5 py-4">
                        <VerificationStatusBadge status={company.verification_status} />
                      </td>
                      <td className="px-5 py-4">
                        <CompanyRowActions
                          company={company}
                          busy={busyId === company.id}
                          onSet={(status) =>
                            void act(
                              company.id,
                              () =>
                                adminSetCompanyVerification(
                                  supabase!,
                                  profile!.id,
                                  company,
                                  status,
                                  reasons[company.id] ?? "",
                                ),
                              `${company.name} is now ${status}.`,
                            )
                          }
                        />
                      </td>
                    </tr>
                  ))}
                  {companies.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-4 text-neutral-600">
                        No companies yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section id="all-placements" className="mt-10 scroll-mt-24">
            <h2 className="text-lg font-semibold text-neutral-900">
              All placements ({placements.length})
            </h2>
            <div className="mt-4 overflow-x-auto rounded-xl border border-neutral-200 bg-white">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                    <th scope="col" className="px-5 py-3 font-semibold">Placement</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Company</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Deadline</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {placements.map((placement) => (
                    <tr key={placement.id} className="border-b border-neutral-100 last:border-0">
                      <td className="px-5 py-4 font-medium text-neutral-900">
                        {placement.title}
                        {placement.listing_type === "training" && (
                          <span className="mt-1 block">
                            <PaidTrainingBadge
                              listingType={placement.listing_type}
                              trainingFeeAmount={placement.training_fee_amount}
                            />
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-neutral-700">
                        {placement.company?.name ?? "—"}
                      </td>
                      <td className="px-5 py-4 text-neutral-700">
                        {formatDate(placement.deadline)}
                      </td>
                      <td className="px-5 py-4">
                        <PlacementStatusBadge status={placement.status} />
                      </td>
                      <td className="px-5 py-4">
                        {placement.status === "approved" && (
                          <button
                            type="button"
                            disabled={busyId === placement.id}
                            onClick={() =>
                              void act(
                                placement.id,
                                () =>
                                  adminSetPlacementStatus(
                                    supabase!,
                                    profile!.id,
                                    placement,
                                    "closed",
                                    reasons[placement.id] ?? "",
                                  ),
                                `"${placement.title}" closed.`,
                              )
                            }
                            className="font-semibold text-red-700 hover:text-red-900 disabled:opacity-60"
                          >
                            Close
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {placements.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-4 text-neutral-600">
                        No placements yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </DashboardShell>
  );
}

function Detail({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex gap-2">
      <dt className="shrink-0 font-medium text-neutral-900">{label}:</dt>
      <dd className="text-neutral-700">{value?.trim() ? value : "—"}</dd>
    </div>
  );
}

function ReasonAndActions({
  reason,
  onReasonChange,
  busy,
  approveLabel,
  approveDisabled,
  rejectLabel,
  onApprove,
  onReject,
}: {
  reason: string;
  onReasonChange: (value: string) => void;
  busy: boolean;
  approveLabel: string;
  approveDisabled?: boolean;
  rejectLabel: string;
  onApprove: () => void;
  onReject: () => void;
}) {
  return (
    <div className="mt-5 border-t border-neutral-100 pt-4">
      <label className="block text-sm font-medium text-neutral-800">
        Reason / note for the audit log (optional)
        <input
          type="text"
          value={reason}
          onChange={(event) => onReasonChange(event.target.value)}
          placeholder="e.g. CAC and official email checked"
          className={`${inputClasses} mt-1.5`}
        />
      </label>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy || approveDisabled}
          onClick={onApprove}
          className={primaryButtonClasses}
        >
          {busy ? "Working…" : approveLabel}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onReject}
          className={dangerButtonClasses}
        >
          {rejectLabel}
        </button>
      </div>
    </div>
  );
}

function CompanyRowActions({
  company,
  busy,
  onSet,
}: {
  company: CompanyRecord;
  busy: boolean;
  onSet: (status: VerificationStatus) => void;
}) {
  const actions: { label: string; status: VerificationStatus; className: string }[] = [];
  if (company.verification_status !== "verified") {
    actions.push({
      label: "Verify",
      status: "verified",
      className: "font-semibold text-emerald-800 hover:text-emerald-900",
    });
  }
  if (company.verification_status === "verified") {
    actions.push({
      label: "Suspend",
      status: "suspended",
      className: "font-semibold text-red-700 hover:text-red-900",
    });
  }
  if (
    company.verification_status === "rejected" ||
    company.verification_status === "suspended"
  ) {
    actions.push({
      label: "Back to pending",
      status: "pending",
      className: "font-semibold text-neutral-600 hover:text-neutral-900",
    });
  }
  if (actions.length === 0) return <span className="text-neutral-400">—</span>;
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1">
      {actions.map((action) => (
        <button
          key={action.status}
          type="button"
          disabled={busy}
          onClick={() => onSet(action.status)}
          className={`${action.className} disabled:opacity-60`}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}

function ReportCard({
  report,
  busy,
  note,
  onNoteChange,
  onResolve,
}: {
  report: ReportRecord;
  busy: boolean;
  note: string;
  onNoteChange: (value: string) => void;
  onResolve: (action: ReportAction, successMessage: string) => void;
}) {
  const isFeeReport = report.reason === "asked_for_fee";
  return (
    <article
      className={`rounded-xl border bg-white p-5 ${
        isFeeReport ? "border-red-300 ring-1 ring-red-100" : "border-neutral-200"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-neutral-900">
            {report.targetName}
            {report.companyName && report.target_type === "placement" && (
              <span className="font-normal text-neutral-600">
                {" "}
                · {report.companyName}
              </span>
            )}
          </h3>
          <p className="mt-0.5 text-sm text-neutral-600">
            {report.target_type === "placement"
              ? report.listingType === "training"
                ? `Paid training${report.trainingFeeAmount != null ? ` (₦${report.trainingFeeAmount.toLocaleString("en-NG")} total)` : ""}`
                : "Placement"
              : "Organisation"}{" "}
            report by {report.reporterName} ·{" "}
            {formatDate(report.created_at.slice(0, 10))}
          </p>
        </div>
        {isFeeReport ? (
          <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-800 ring-1 ring-inset ring-red-200">
            Fee demand — priority
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
            {REPORT_REASON_LABELS[report.reason] ?? report.reason}
          </span>
        )}
      </div>

      {isFeeReport && (
        <p className="mt-2 text-sm font-medium text-red-800">
          {REPORT_REASON_LABELS[report.reason]} — students never pay for a
          placement, and paid training may not charge beyond its stated
          total.
        </p>
      )}
      {report.details && (
        <blockquote className="mt-3 rounded-lg bg-neutral-50 px-4 py-3 text-sm leading-6 text-neutral-700">
          {report.details}
        </blockquote>
      )}
      <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {report.placementStatus && (
          <Detail label="Placement status" value={report.placementStatus} />
        )}
        {report.companyStatus && (
          <Detail label="Organisation status" value={report.companyStatus} />
        )}
      </dl>

      <div className="mt-5 border-t border-neutral-100 pt-4">
        <label className="block text-sm font-medium text-neutral-800">
          Resolution note for the audit log (optional)
          <input
            type="text"
            value={note}
            onChange={(event) => onNoteChange(event.target.value)}
            placeholder="e.g. Called the organisation; fee demand confirmed"
            className={`${inputClasses} mt-1.5`}
          />
        </label>
        <div className="mt-4 flex flex-wrap gap-3">
          {report.target_type === "placement" &&
            report.placementStatus !== "closed" && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onResolve(
                    "close_placement",
                    `"${report.targetName}" closed and report resolved.`,
                  )
                }
                className={dangerButtonClasses}
              >
                Close placement
              </button>
            )}
          {report.companyStatus !== "suspended" && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onResolve(
                  "suspend_company",
                  `${report.companyName ?? report.targetName} suspended and report resolved.`,
                )
              }
              className={dangerButtonClasses}
            >
              Suspend organisation
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => onResolve("dismiss", "Report dismissed.")}
            className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-800 transition-colors hover:bg-neutral-50 disabled:opacity-60"
          >
            {busy ? "Working…" : "Dismiss report"}
          </button>
        </div>
      </div>
    </article>
  );
}
