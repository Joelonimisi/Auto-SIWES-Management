import Link from "next/link";
import type { ReactNode } from "react";

export interface DashboardNavItem {
  label: string;
  href?: string;
  /** e.g. "Week 3" — shown as a small tag; item is not a link yet. */
  comingIn?: string;
  active?: boolean;
}

/** Shell for the student / company / admin areas. */
export function DashboardShell({
  title,
  description,
  navItems,
  note,
  children,
}: {
  title: string;
  description: string;
  navItems: DashboardNavItem[];
  note?: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="grid min-w-0 gap-8 lg:grid-cols-4">
        <aside className="min-w-0 lg:col-span-1">
          <nav
            aria-label={`${title} sections`}
            className="rounded-xl border border-neutral-200 bg-white p-3"
          >
            <ul className="flex flex-wrap gap-1 lg:flex-col lg:flex-nowrap">
              {navItems.map((item) => {
                const classes = `flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                  item.active
                    ? "bg-emerald-50 text-emerald-900"
                    : item.href
                      ? "text-neutral-700 hover:bg-neutral-100"
                      : "text-neutral-500"
                }`;
                const content = (
                  <>
                    {item.label}
                    {item.comingIn && (
                      <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                        {item.comingIn}
                      </span>
                    )}
                  </>
                );
                return (
                  <li key={item.label}>
                    {item.href ? (
                      <Link
                        href={item.href}
                        aria-current={item.active ? "page" : undefined}
                        className={classes}
                      >
                        {content}
                      </Link>
                    ) : (
                      <span aria-current={item.active ? "page" : undefined} className={classes}>
                        {content}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
          {note && (
            <p className="mt-3 px-1 text-xs leading-5 text-neutral-500">{note}</p>
          )}
        </aside>

        <section className="min-w-0 lg:col-span-3">
          <h1 className="text-3xl font-bold tracking-tight text-neutral-900">{title}</h1>
          <p className="mt-2 max-w-2xl text-base leading-7 text-neutral-600">{description}</p>
          <div className="mt-8">{children}</div>
        </section>
      </div>
    </div>
  );
}

export function ComingSoonCard({
  title,
  body,
  week,
}: {
  title: string;
  body: string;
  week: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-neutral-900">{title}</h2>
        <span className="shrink-0 rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
          {week}
        </span>
      </div>
      <p className="mt-2 text-sm leading-6 text-neutral-600">{body}</p>
    </div>
  );
}
