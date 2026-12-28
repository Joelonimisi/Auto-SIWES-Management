"use client";

import { ApplicantsReview } from "@/components/applicants-review";
import { DashboardShell } from "@/components/dashboard-shell";
import { RequireRole } from "@/components/require-role";
import { companyNavItems } from "@/components/student-nav";

export function PlacementApplicantsClient({ placementId }: { placementId: string }) {
  return (
    <RequireRole roles={["company", "admin"]}>
      <DashboardShell
        title="Placement applicants"
        description="Students who applied to this placement, with their profiles and submitted documents."
        navItems={companyNavItems("applicants")}
      >
        <ApplicantsReview placementId={placementId} />
      </DashboardShell>
    </RequireRole>
  );
}
