import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "How SIWES Placements handles your account, profile, and documents. Documents are private by default and only shared with organisations you apply to.",
  openGraph: {
    title: "Privacy policy · SIWES Placements",
    description:
      "How SIWES Placements handles your account, profile, and documents.",
    type: "website",
  },
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
        Privacy policy
      </h1>
      <p className="mt-2 text-sm text-neutral-500">
        Last updated 29 December 2026. This page explains, in plain language,
        what we collect and why. It is written for Nigerian students and
        organisations using SIWES Placements.
      </p>

      <div className="mt-8 space-y-8 text-base leading-7 text-neutral-700">
        <section>
          <h2 className="text-lg font-semibold text-neutral-900">
            What we collect
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>
              <strong>Account details:</strong> your email address and
              password (stored securely by our authentication provider,
              Supabase — we never see your password), your name, and your
              role (student, organisation, or admin).
            </li>
            <li>
              <strong>Student profile:</strong> phone number, school, course,
              level, skills, preferred states, and preferred duration — only
              what you choose to fill in.
            </li>
            <li>
              <strong>Documents you upload:</strong> CV, school placement /
              introduction letter, transcript, passport photograph, or other
              files you add to your document vault.
            </li>
            <li>
              <strong>Activity on the platform:</strong> placements you save,
              applications you submit (including your cover note and which
              documents you attached), status changes, notifications, and
              reports you make.
            </li>
            <li>
              <strong>Organisation details:</strong> organisation name,
              industry, location, address, website, official email, and CAC
              number if provided, plus the placements posted.
            </li>
          </ul>
          <p className="mt-2">
            We do not collect payment details. Students never pay for
            placement on this platform, and there is nothing to buy.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-neutral-900">
            Your documents are private by default
          </h2>
          <p className="mt-2">
            Uploaded documents live in a private storage bucket. Nobody can
            browse them. When you apply to a placement, only the documents
            you attach to that application become visible to that
            organisation, through short-lived signed links. Organisations you
            have not applied to cannot see your documents. Platform admins can
            access records when investigating reports or abuse.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-neutral-900">
            How we use your information
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>To show you verified placements and let you apply and track applications.</li>
            <li>To let organisations review applicants for their own placements.</li>
            <li>To verify organisations and moderate listings (including fee-demand reports).</li>
            <li>To send you notifications about your applications, in the app and — once enabled — by email.</li>
            <li>To keep the platform safe: preventing duplicate applications, scams, and abuse.</li>
          </ul>
          <p className="mt-2">
            We do not sell your personal information, and we do not use it for
            advertising.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-neutral-900">
            Who processes your data
          </h2>
          <p className="mt-2">
            We use Supabase (database, authentication, and private file
            storage) and Vercel (website hosting). If email notifications are
            enabled, messages are sent through Resend. These providers process
            data only to run the service.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-neutral-900">
            Reports and safety
          </h2>
          <p className="mt-2">
            If you report a placement or organisation, your report — including
            your name — is visible to platform admins so we can follow up. It
            is not shown to the organisation you reported. Admin actions on
            reports, verifications, and approvals are recorded in an audit
            log.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-neutral-900">
            Keeping and deleting your data
          </h2>
          <p className="mt-2">
            You can delete documents from your vault at any time, unless they
            are attached to a submitted application (so the organisation’s
            record stays complete). To delete your account and personal data,
            or to ask what we hold about you, email us at{" "}
            <a
              href="mailto:support@siwesmanager.cv"
              className="font-semibold text-emerald-800 hover:text-emerald-900"
            >
              support@siwesmanager.cv
            </a>
            . We will handle requests in line with the Nigeria Data
            Protection Act 2023.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-neutral-900">Cookies</h2>
          <p className="mt-2">
            We use browser storage only to keep you signed in. We do not use
            advertising or cross-site tracking cookies.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-neutral-900">Changes</h2>
          <p className="mt-2">
            If this policy changes in a way that matters, we will update this
            page and the date above. See also our{" "}
            <Link href="/terms" className="font-semibold text-emerald-800 hover:text-emerald-900">
              terms of use
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
