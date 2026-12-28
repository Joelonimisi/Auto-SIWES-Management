import type { Metadata } from "next";
import { SampleDataNotice } from "@/components/badges";
import { ComingSoonCard, DashboardShell } from "@/components/dashboard-shell";

export const metadata: Metadata = { title: "Admin" };

const SAMPLE_QUEUES = [
  { label: "Companies awaiting verification", count: 3 },
  { label: "Placements awaiting review", count: 5 },
  { label: "Open reports", count: 1 },
  { label: "Live placements", count: 6 },
];

export default function AdminPage() {
  return (
    <DashboardShell
      title="Admin"
      description="The trust desk: approve companies and placements, seed verified listings, act on reports, and watch the numbers. Queues arrive in Week 2 — the counts below are sample data."
      navItems={[
        { label: "Overview", active: true },
        { label: "Company approvals", comingIn: "Week 2" },
        { label: "Placement approvals", comingIn: "Week 2" },
        { label: "Seed a listing", comingIn: "Week 2" },
        { label: "Reports", comingIn: "Week 4" },
        { label: "Stats", comingIn: "Week 4" },
      ]}
    >
      <SampleDataNotice />

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {SAMPLE_QUEUES.map((queue) => (
          <div key={queue.label} className="rounded-xl border border-neutral-200 bg-white p-5">
            <p className="text-3xl font-bold text-neutral-900">{queue.count}</p>
            <p className="mt-1 text-sm leading-5 text-neutral-600">
              {queue.label} <span className="text-neutral-400">(sample)</span>
            </p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <ComingSoonCard
          title="Approval queues"
          week="Week 2"
          body="Nothing goes live unreviewed: new companies and new placements wait here for approval or rejection with a reason. Every action is written to the audit log."
        />
        <ComingSoonCard
          title="Reports & takedown"
          week="Week 4"
          body="Students can report fake listings and fee demands. Reports land here for fast takedown — the no-fees rule only works if enforcement is quick."
        />
      </div>
    </DashboardShell>
  );
}
