import { connection } from "next/server";
import { PlacementApplicantsClient } from "./applicants-client";

// Authenticated, per-user page: opt out of the prerendered shell under
// Cache Components (same pattern as placements/[id]/edit).
export const instant = false;

export default async function PlacementApplicantsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  return <PlacementApplicantsClient placementId={id} />;
}
