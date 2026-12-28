import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Fire-and-forget email trigger (Week 4). Mutations happen client-side under
 * RLS, so after a successful mutation the client asks the server route to
 * send the matching email. The client only sends an event type + row id —
 * never a recipient or message content. The server verifies the caller's
 * JWT, checks they are a party to the event, re-reads the row, and only
 * then sends (see app/api/email/notify/route.ts). When email env vars are
 * unset the route is a no-op, so this is safe to call unconditionally.
 * Failures are swallowed: email must never break the actual workflow.
 */
export type EmailEvent =
  | { type: "application_submitted"; applicationId: string }
  | { type: "application_status_changed"; applicationId: string }
  | { type: "company_verified"; companyId: string }
  | { type: "placement_approved"; placementId: string };

export async function notifyEmailEvent(
  supabase: SupabaseClient,
  event: EmailEvent,
): Promise<void> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return;
    await fetch("/api/email/notify", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(event),
      keepalive: true,
    });
  } catch {
    // Best-effort only — in-app notifications are the reliable channel.
  }
}
