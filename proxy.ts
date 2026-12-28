import { NextResponse, type NextRequest } from "next/server";

/**
 * Placement detail pages stream behind a prerendered shell (Cache
 * Components), so notFound() inside the page renders the 404 UI but keeps
 * a 200 status. This proxy runs before rendering and returns a real 404
 * for unknown or RLS-hidden slugs (pending/unverified/expired listings
 * are invisible to the anon key, exactly as on the page itself).
 *
 * Only runs when Supabase is configured; in seed-fallback mode, or if the
 * check itself fails, the request passes through and the page decides.
 */
export async function proxy(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) return NextResponse.next();

  const slug = request.nextUrl.pathname.split("/")[2];
  if (!slug) return NextResponse.next();

  const today = new Date().toISOString().slice(0, 10);
  const query = new URLSearchParams({
    select: "slug",
    slug: `eq.${decodeURIComponent(slug)}`,
    status: "eq.approved",
    deadline: `gte.${today}`,
  });

  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/placements?${query.toString()}`,
      {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
        },
        cache: "no-store",
      },
    );
    if (!response.ok) return NextResponse.next();
    const rows = (await response.json()) as unknown[];
    if (rows.length > 0) return NextResponse.next();
  } catch {
    return NextResponse.next();
  }

  return NextResponse.rewrite(new URL("/placement-not-found", request.url), {
    status: 404,
  });
}

export const config = {
  matcher: "/placements/:slug",
};
