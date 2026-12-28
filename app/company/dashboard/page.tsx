import type { Metadata } from "next";
import { SampleDataNotice } from "@/components/badges";
import { ComingSoonCard, DashboardShell } from "@/components/dashboard-shell";

export const metadata: Metadata = { title: "Company dashboard" };

const SAMPLE_ROWS = [
  { placement: "Software Development Intern (SIWES)", slots: 4, applicants: 23, shortlisted: 6, status: "Open · sample" },
  { placement: "IT Support Intern (SIWES)", slots: 3, applicants: 11, shortlisted: 0, status: "Open · sample" },
];

export default function CompanyDashboardPage() {
  return (
    <DashboardShell
      title="Company dashboard"
      description="Post placements, review applicants with their CVs and placement letters attached, and move students through shortlist, interview, and acceptance. Company accounts and verification arrive in Week 2 — this is a layout preview with sample numbers."
      navItems={[
        { label: "Overview", active: true },
        { label: "My placements", comingIn: "Week 2" },
        { label: "Post a placement", comingIn: "Week 2" },
        { label: "Applicants", comingIn: "Week 3" },
        { label: "Company profile", comingIn: "Week 2" },
        { label: "Verification", comingIn: "Week 2" },
      ]}
    >
      <SampleDataNotice />

      <h2 className="mt-8 text-lg font-semibold text-neutral-900">
        Your placements <span className="text-sm font-normal text-neutral-500">(sample preview)</span>
      </h2>
      <div className="mt-4 overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
              <th scope="col" className="px-5 py-3 font-semibold">Placement</th>
              <th scope="col" className="px-5 py-3 font-semibold">Slots</th>
              <th scope="col" className="px-5 py-3 font-semibold">Applicants</th>
              <th scope="col" className="px-5 py-3 font-semibold">Shortlisted</th>
              <th scope="col" className="px-5 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {SAMPLE_ROWS.map((row) => (
              <tr key={row.placement} className="border-b border-neutral-100 last:border-0">
                <td className="px-5 py-4 font-medium text-neutral-900">{row.placement}</td>
                <td className="px-5 py-4 text-neutral-700">{row.slots}</td>
                <td className="px-5 py-4 text-neutral-700">{row.applicants}</td>
                <td className="px-5 py-4 text-neutral-700">{row.shortlisted}</td>
                <td className="px-5 py-4 text-neutral-700">{row.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <ComingSoonCard
          title="Verification before publishing"
          week="Week 2"
          body="Register with your organisation's details and official email. An admin verifies the organisation before any placement goes live — that is what makes the verified badge mean something."
        />
        <ComingSoonCard
          title="Applicant review"
          week="Week 3"
          body="See each applicant's profile, CV, and school placement letter, then update their status with a note. Students are notified automatically at every step."
        />
      </div>
    </DashboardShell>
  );
}
