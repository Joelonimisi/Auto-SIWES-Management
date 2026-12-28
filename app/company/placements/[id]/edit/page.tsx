import { connection } from "next/server";
import { EditPlacementClient } from "./edit-client";

// Authenticated, per-user page: opt out of the prerendered shell under
// Cache Components (same pattern as placements/[slug]).
export const instant = false;

export default async function EditPlacementPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  return <EditPlacementClient placementId={id} />;
}
