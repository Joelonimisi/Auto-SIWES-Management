import type { DashboardNavItem } from "./dashboard-shell";

export type StudentSection =
  | "overview"
  | "applications"
  | "saved"
  | "documents"
  | "profile"
  | "notifications";

export function studentNavItems(active: StudentSection): DashboardNavItem[] {
  const items: { section: StudentSection; label: string; href: string }[] = [
    { section: "overview", label: "Overview", href: "/dashboard" },
    { section: "applications", label: "My applications", href: "/dashboard/applications" },
    { section: "saved", label: "Saved placements", href: "/dashboard/saved" },
    { section: "documents", label: "Document vault", href: "/dashboard/documents" },
    { section: "profile", label: "Profile", href: "/dashboard/profile" },
    { section: "notifications", label: "Notifications", href: "/dashboard/notifications" },
  ];
  return items.map((item) => ({
    label: item.label,
    href: item.href,
    active: item.section === active,
  }));
}

export type CompanySection =
  | "overview"
  | "post"
  | "applicants"
  | "profile"
  | "notifications";

export function companyNavItems(active: CompanySection): DashboardNavItem[] {
  const items: { section: CompanySection; label: string; href: string }[] = [
    { section: "overview", label: "Overview", href: "/company/dashboard" },
    { section: "post", label: "Post a placement", href: "/company/placements/new" },
    { section: "applicants", label: "Applicants", href: "/company/applicants" },
    { section: "profile", label: "Company profile", href: "/company/profile" },
    { section: "notifications", label: "Notifications", href: "/company/notifications" },
  ];
  return items.map((item) => ({
    label: item.label,
    href: item.href,
    active: item.section === active,
  }));
}
