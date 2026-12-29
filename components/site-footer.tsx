import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-neutral-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-5">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-800 text-sm font-bold text-white"
            >
              S
            </span>
            <span className="text-base font-semibold tracking-tight text-neutral-900">
              SIWES Placements
            </span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-6 text-neutral-600">
            A placement platform for Nigerian students: find verified SIWES
            placements, apply with your documents, and track your application
            to acceptance in one place.
          </p>
          <p className="mt-4 text-sm font-medium text-emerald-900">
            Students never pay for placement through this platform.
          </p>
        </div>

        <nav aria-label="Students">
          <h3 className="text-sm font-semibold text-neutral-900">Students</h3>
          <ul className="mt-3 space-y-2 text-sm text-neutral-600">
            <li>
              <Link href="/placements" className="hover:text-emerald-800">
                Browse placements
              </Link>
            </li>
            <li>
              <Link href="/signup" className="hover:text-emerald-800">
                Create student account
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="hover:text-emerald-800">
                Student dashboard
              </Link>
            </li>
            <li>
              <Link href="/#how-it-works" className="hover:text-emerald-800">
                How it works
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="Companies">
          <h3 className="text-sm font-semibold text-neutral-900">Companies</h3>
          <ul className="mt-3 space-y-2 text-sm text-neutral-600">
            <li>
              <Link href="/#for-companies" className="hover:text-emerald-800">
                Post a placement
              </Link>
            </li>
            <li>
              <Link href="/signup" className="hover:text-emerald-800">
                Create company account
              </Link>
            </li>
            <li>
              <Link href="/company/dashboard" className="hover:text-emerald-800">
                Company dashboard
              </Link>
            </li>
            <li>
              <Link href="/#trust" className="hover:text-emerald-800">
                Verification &amp; trust rules
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="Legal">
          <h3 className="text-sm font-semibold text-neutral-900">Legal</h3>
          <ul className="mt-3 space-y-2 text-sm text-neutral-600">
            <li>
              <Link href="/privacy" className="hover:text-emerald-800">
                Privacy policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-emerald-800">
                Terms of use
              </Link>
            </li>
            <li>
              <a
                href="mailto:support@siwesmanager.cv"
                className="hover:text-emerald-800"
              >
                support@siwesmanager.cv
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-neutral-200">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-xs text-neutral-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>Auto-SIWES-Management. Listings marked “Sample listing” are fictional examples.</p>
          <p>Starting with Federal University Lokoja &amp; Kogi State.</p>
        </div>
      </div>
    </footer>
  );
}
