"use client";

import { ApplicantsReview } from "@/components/applicants-review";
import { DashboardShell } from "@/components/dashboard-shell";
import { RequireRole } from "@/components/require-role";
import { companyNavItems } from "@/components/student-nav";

export default function CompanyApplicantsPage() {
  return (
    <RequireRole roles={["company", "admin"]}>
      <DashboardShell
        title="Applicants"
        description="Review students who applied to your placements, open their submitted documents, and move them through the pipeline. Every change notifies the student."
        navItems={companyNavItems("applicants")}
      >
        <ApplicantsReview />
      </DashboardShell>
    </RequireRole>
  );
}
