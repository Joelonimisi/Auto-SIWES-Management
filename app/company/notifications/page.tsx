"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import { NotificationsList } from "@/components/notifications-list";
import { RequireRole } from "@/components/require-role";
import { companyNavItems } from "@/components/student-nav";

export default function CompanyNotificationsPage() {
  return (
    <RequireRole roles={["company", "admin"]}>
      <DashboardShell
        title="Notifications"
        description="New applications and withdrawals, newest first."
        navItems={companyNavItems("notifications")}
      >
        <NotificationsList />
      </DashboardShell>
    </RequireRole>
  );
}
