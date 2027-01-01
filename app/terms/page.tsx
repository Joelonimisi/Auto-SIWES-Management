import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of use",
  description:
    "The rules for using SIWES Manager: students never pay for placement, organisations must be real and verified, and listings must be honest.",
  openGraph: {
    title: "Terms of use · SIWES Manager",
    description:
      "The rules for using SIWES Manager: students never pay for placement, organisations must be real and verified, and listings must be honest.",
    type: "website",
  },
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
        Terms of use
      </h1>
      <p className="mt-2 text-sm text-neutral-500">
        Last updated 1 January 2027. By creating an account or using SIWES
        Manager, you agree to these terms.
      </p>

      <div className="mt-8 space-y-8 text-base leading-7 text-neutral-700">
        <section className="rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4">
          <h2 className="text-lg font-semibold text-emerald-900">
            The hard rule: students never pay for placement
          </h2>
          <p className="mt-2 text-emerald-900">
            No organisation, agent, or individual may charge a student money
            for a SIWES placement obtained through this platform — not as an
            application fee, processing fee, or anything else. The one
            exception is a clearly labelled <strong>paid training</strong>{" "}
            listing: a verified training organisation may charge for its
            training programme only when the total fee is stated upfront on
            the listing, and nothing beyond that stated total may ever be
            charged. SIWES Manager does not collect that payment. Any other
            fee demand — including extra charges on top of a stated training
            fee — means the listing is removed and the organisation is
            suspended. If anyone asks you for money outside these rules, do
            not pay; report it from the listing page.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-neutral-900">
            What this platform is
          </h2>
          <p className="mt-2">
            SIWES Manager helps Nigerian students find verified SIWES
            placements, apply with their documents, and track applications.
            Organisations post placements and review applicants. We verify
            organisations and review listings before they go public, but we
            are not your school, your employer, or the Industrial Training
            Fund (ITF), and using the platform does not guarantee a placement.
            Your school’s SIWES requirements still apply.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-neutral-900">
            Student accounts
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>Use your real name and accurate school/course information.</li>
            <li>Only upload documents that are yours and genuine (your CV, your school’s placement letter, and so on).</li>
            <li>One application per placement. Withdrawing is final for that placement.</li>
            <li>Do not pay anyone for a placement. For paid training, never pay more than the total fee stated on the listing — and report anyone who asks for more.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-neutral-900">
            Organisation accounts
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>Register only a real organisation you are authorised to represent, with accurate details (official email, address, CAC number where applicable).</li>
            <li>Post only genuine listings with honest stipend, location, duration, slots, and deadline information. Close listings when slots are filled.</li>
            <li>Never ask students for fees for a placement, on or off the platform. Paid training may be listed only by verified organisations, only with the total fee stated upfront, and no application, registration, processing, or other charge beyond that total.</li>
            <li>Use applicant documents only to assess that application. Do not share, sell, or reuse them for other purposes.</li>
            <li>Keep application statuses up to date so students are not left waiting without information.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-neutral-900">
            Verification and moderation
          </h2>
          <p className="mt-2">
            Organisations are verified by an admin before their listings can
            go public, and every listing is reviewed before approval. We may
            reject, close, or remove listings, and suspend organisations that
            break these terms — especially the fee rules — or that receive
            credible reports. Admin decisions are recorded in an audit log.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-neutral-900">
            Sample listings
          </h2>
          <p className="mt-2">
            While the platform is being built, some listings are clearly
            labelled “Sample listing”. These are fictional examples, not real
            placements, and cannot be applied to. They will be removed before
            public launch.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-neutral-900">
            Acceptable use
          </h2>
          <p className="mt-2">
            Do not impersonate another person or organisation, upload harmful
            or unlawful content, attempt to access other users’ accounts or
            documents, scrape the platform, or interfere with its operation.
            Accounts that do so may be suspended or removed.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-neutral-900">
            Availability and liability
          </h2>
          <p className="mt-2">
            The platform is provided as-is. We work to keep listings accurate
            and verified, but placement details come from organisations, and
            final acceptance is always the organisation’s decision. We are not
            liable for losses arising from arrangements made outside the
            platform, including any payment a student makes to a third party
            outside the fee rules above.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-neutral-900">Contact</h2>
          <p className="mt-2">
            Questions about these terms or a listing? Email{" "}
            <a
              href="mailto:support@siwesmanager.cv"
              className="font-semibold text-emerald-800 hover:text-emerald-900"
            >
              support@siwesmanager.cv
            </a>
            . To report a placement or organisation — especially anyone
            asking for money — use the report link on the placement page so
            it reaches the admin queue.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-neutral-900">Changes</h2>
          <p className="mt-2">
            We may update these terms; material changes will be reflected on
            this page with a new date. See also our{" "}
            <Link href="/privacy" className="font-semibold text-emerald-800 hover:text-emerald-900">
              privacy policy
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
