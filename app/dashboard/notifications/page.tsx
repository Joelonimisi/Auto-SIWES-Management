"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import { NotificationsList } from "@/components/notifications-list";
import { RequireRole } from "@/components/require-role";
import { studentNavItems } from "@/components/student-nav";

export default function StudentNotificationsPage() {
  return (
    <RequireRole roles={["student", "admin"]}>
      <DashboardShell
        title="Notifications"
        description="Application status changes and updates, newest first."
        navItems={studentNavItems("notifications")}
      >
        <NotificationsList />
      </DashboardShell>
    </RequireRole>
  );
}
