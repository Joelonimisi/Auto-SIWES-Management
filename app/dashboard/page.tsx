import type { Metadata } from "next";
import Link from "next/link";
import { SampleDataNotice } from "@/components/badges";
import { RequireRole } from "@/components/require-role";
import { ComingSoonCard, DashboardShell } from "@/components/dashboard-shell";
import {
  APPLICATION_STATUS_LABELS,
  APPLICATION_TRACKER_STEPS,
  type ApplicationStatus,
} from "@/lib/types";

export const metadata: Metadata = { title: "Student dashboard" };

const SAMPLE_APPLICATIONS: {
  title: string;
  company: string;
  status: ApplicationStatus;
  submitted: string;
}[] = [
  {
    title: "Software Development Intern (SIWES)",
    company: "Lokoja Digital Works",
    status: "shortlisted",
    submitted: "Sample · submitted 12 Jan 2027",
  },
  {
    title: "IT Support Intern (SIWES)",
    company: "Confluence Health Systems",
    status: "under_review",
    submitted: "Sample · submitted 15 Jan 2027",
  },
  {
    title: "Cloud Support Intern (SIWES)",
    company: "Abuja Cloud Partners",
    status: "applied",
    submitted: "Sample · submitted 18 Jan 2027",
  },
];

export default function StudentDashboardPage() {
  return (
    <RequireRole roles={["student", "admin"]}>
    <DashboardShell
      title="Student dashboard"
      description="Your applications, saved placements, and documents in one place. The tracker below is a sample preview — real applications arrive in Week 3."
      navItems={[
        { label: "Overview", href: "/dashboard", active: true },
        { label: "My applications", comingIn: "Week 3" },
        { label: "Saved placements", comingIn: "Week 3" },
        { label: "Document vault", comingIn: "Week 3" },
        { label: "Profile", comingIn: "Week 3" },
        { label: "Notifications", comingIn: "Week 3" },
      ]}
    >
      <SampleDataNotice />

      <h2 className="mt-8 text-lg font-semibold text-neutral-900">
        Application tracker <span className="text-sm font-normal text-neutral-500">(sample preview)</span>
      </h2>
      <div className="mt-4 space-y-4">
        {SAMPLE_APPLICATIONS.map((application) => (
          <article
            key={application.title}
            className="rounded-xl border border-neutral-200 bg-white p-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-neutral-900">{application.title}</h3>
                <p className="mt-0.5 text-sm text-neutral-600">
                  {application.company} · {application.submitted}
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200">
                {APPLICATION_STATUS_LABELS[application.status]}
              </span>
            </div>
            <TrackerProgress status={application.status} />
          </article>
        ))}
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <ComingSoonCard
          title="Document vault"
          week="Week 3"
          body="Upload your CV and school placement letter once, then reuse them for every application. Documents stay private — only organisations you apply to can open them."
        />
        <ComingSoonCard
          title="Deadline reminders"
          week="Week 3"
          body="Save placements you are interested in and get reminded before applications close, plus an email whenever an application changes status."
        />
      </div>

      <p className="mt-8 text-sm text-neutral-600">
        In the meantime,{" "}
        <Link href="/placements" className="font-semibold text-emerald-800 hover:text-emerald-900">
          browse placements
        </Link>{" "}
        to see how listings and filters work.
      </p>
    </DashboardShell>
    </RequireRole>
  );
}

function TrackerProgress({ status }: { status: ApplicationStatus }) {
  const currentIndex = APPLICATION_TRACKER_STEPS.indexOf(status);
  return (
    <ol className="mt-5 flex" aria-label={`Status: ${APPLICATION_STATUS_LABELS[status]}`}>
      {APPLICATION_TRACKER_STEPS.map((step, index) => {
        const reached = index <= currentIndex;
        return (
          <li key={step} className="flex flex-1 flex-col items-center last:flex-none">
            <div className="flex w-full items-center">
              <span
                aria-hidden="true"
                className={`h-1 flex-1 rounded ${index === 0 ? "invisible" : reached ? "bg-emerald-700" : "bg-neutral-200"}`}
              />
              <span
                aria-hidden="true"
                className={`h-3 w-3 shrink-0 rounded-full ring-2 ring-white ${
                  reached ? "bg-emerald-700" : "bg-neutral-300"
                }`}
              />
              <span
                aria-hidden="true"
                className={`h-1 flex-1 rounded ${index === APPLICATION_TRACKER_STEPS.length - 1 ? "invisible" : index < currentIndex ? "bg-emerald-700" : "bg-neutral-200"}`}
              />
            </div>
            <span
              className={`mt-2 hidden text-center text-[11px] font-medium sm:block ${
                reached ? "text-emerald-900" : "text-neutral-400"
              }`}
            >
              {APPLICATION_STATUS_LABELS[step]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
