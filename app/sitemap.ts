import type { MetadataRoute } from "next";
import { getPlacements } from "@/lib/placements";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://auto-siwes-management.vercel.app"
).replace(/\/$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/placements`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.3 },
  ];

  // Public, approved, unexpired listings only (same rule as the site).
  // Sample listings are excluded so fictional pages are never indexed as
  // real placements.
  const { placements } = await getPlacements();
  const placementPages: MetadataRoute.Sitemap = placements
    .filter((placement) => !placement.isSample)
    .map((placement) => ({
      url: `${SITE_URL}/placements/${placement.slug}`,
      lastModified: placement.lastConfirmedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));

  return [...staticPages, ...placementPages];
}
