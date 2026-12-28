import Link from "next/link";

/**
 * Account-security block for profile pages. The reset page doubles as
 * change-password when visited with a normal signed-in session.
 */
export function AccountSecuritySection() {
  return (
    <section className="mt-6 max-w-2xl rounded-xl border border-neutral-200 bg-white p-6">
      <h2 className="text-base font-semibold text-neutral-900">
        Account security
      </h2>
      <p className="mt-1 text-sm leading-6 text-neutral-600">
        Change the password you use to log in. You will stay signed in on
        this device.
      </p>
      <Link
        href="/reset-password"
        className="mt-3 inline-block font-semibold text-emerald-800 hover:text-emerald-900"
      >
        Change password
      </Link>
    </section>
  );
}
