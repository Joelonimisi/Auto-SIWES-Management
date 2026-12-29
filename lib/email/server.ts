/**
 * Server-only email sending via Brevo's HTTP API (no SDK dependency),
 * with Resend as fallback. SERVER ONLY: never import from a Client
 * Component — API keys must never reach the browser.
 *
 * Email is OFF by default. It activates only when EMAIL_FROM plus one
 * provider key are set (in Vercel → Project → Settings → Environment
 * Variables; see LAUNCH.md):
 *   BREVO_API_KEY   — from brevo.com → Settings → SMTP & API (preferred;
 *                     Resend domain verification failed 2026-12-29 despite
 *                     correct DNS, support ticket filed)
 *   RESEND_API_KEY  — fallback, used only when BREVO_API_KEY is unset
 *   EMAIL_FROM      — production: "SIWES Placements <noreply@siwesmanager.cv>"
 * The notify route additionally needs SUPABASE_SERVICE_ROLE_KEY (server
 * only) to look up recipient email addresses from Supabase Auth.
 */

export function isEmailConfigured(): boolean {
  return Boolean(
    (process.env.BREVO_API_KEY || process.env.RESEND_API_KEY) &&
      process.env.EMAIL_FROM,
  );
}

function parseFrom(value: string): { email: string; name?: string } {
  const match = value.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (!match) return { email: value.trim() };
  const name = match[1].replace(/^"|"$/g, "").trim();
  return name ? { email: match[2].trim(), name } : { email: match[2].trim() };
}

export function siteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ??
    "https://siwesmanager.cv"
  ).replace(/\/$/, "");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export interface EmailMessage {
  to: string;
  subject: string;
  /** Plain-text body; paragraphs separated by blank lines. */
  text: string;
  /** Optional call-to-action rendered as a button/link in HTML. */
  cta?: { label: string; url: string };
}

export async function sendEmail(
  message: EmailMessage,
): Promise<{ sent: boolean; skipped?: boolean; error?: string }> {
  if (!isEmailConfigured()) return { sent: false, skipped: true };
  if (typeof window !== "undefined") {
    throw new Error("sendEmail must never run in the browser.");
  }

  const paragraphs = message.text
    .split(/\n{2,}/)
    .map((paragraph) => `<p style="margin:0 0 16px">${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`)
    .join("");
  const cta = message.cta
    ? `<p style="margin:24px 0"><a href="${escapeHtml(message.cta.url)}" style="background:#166534;color:#ffffff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600">${escapeHtml(message.cta.label)}</a></p>`
    : "";
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#171717;max-width:560px;margin:0 auto;padding:24px">
<p style="font-weight:700;font-size:17px;margin:0 0 20px">SIWES Placements</p>
${paragraphs}${cta}
<p style="margin:32px 0 0;font-size:13px;color:#525252">Students never pay for placement through this platform. If anyone asks you for money for a placement, report it on the site and do not pay.</p>
<p style="margin:8px 0 0;font-size:13px;color:#525252">Questions? Email <a href="mailto:support@siwesmanager.cv" style="color:#166534">support@siwesmanager.cv</a>.</p>
</div>`;
  const text = message.cta
    ? `${message.text}\n\n${message.cta.label}: ${message.cta.url}\n\nStudents never pay for placement through this platform. Questions? Email support@siwesmanager.cv.`
    : `${message.text}\n\nStudents never pay for placement through this platform. Questions? Email support@siwesmanager.cv.`;

  try {
    const brevoKey = process.env.BREVO_API_KEY;
    const response = brevoKey
      ? await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: {
            "api-key": brevoKey,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            sender: parseFrom(process.env.EMAIL_FROM as string),
            to: [{ email: message.to }],
            subject: message.subject,
            textContent: text,
            htmlContent: html,
          }),
        })
      : await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: process.env.EMAIL_FROM,
            to: [message.to],
            subject: message.subject,
            text,
            html,
          }),
        });
    if (!response.ok) {
      const provider = brevoKey ? "Brevo" : "Resend";
      const body = await response.text().catch(() => "");
      console.error(`[email] ${provider} rejected send (${response.status}): ${body.slice(0, 300)}`);
      return { sent: false, error: `${provider} responded ${response.status}` };
    }
    return { sent: true };
  } catch (error) {
    console.error("[email] send failed", error);
    return { sent: false, error: "Email send failed" };
  }
}
