import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Server-side TMDB proxy: the API key stays in the server-only
// TMDB_API_KEY env var and is never shipped to the browser.
// Only these TMDB endpoints may be proxied.
const ALLOWED_PATHS = new Set(["search/movie", "movie/upcoming"]);
const TMDB_BASE = "https://api.themoviedb.org/3";

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ path: string[] }> }
) {
    const { path } = await params;
    const endpoint = path.join("/");
    if (!ALLOWED_PATHS.has(endpoint)) {
        return NextResponse.json(
            { success: false, error: "Endpoint not allowed" },
            { status: 404 }
        );
    }

    const apiKey = process.env.TMDB_API_KEY;
    if (!apiKey) {
        return NextResponse.json(
            { success: false, error: "TMDB API key is not configured" },
            { status: 500 }
        );
    }

    const search = new URLSearchParams(request.nextUrl.searchParams);
    search.delete("api_key");
    search.set("api_key", apiKey);

    const res = await fetch(`${TMDB_BASE}/${endpoint}?${search.toString()}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
    });
    const data = await res.json().catch(() => null);
    return NextResponse.json(data ?? { success: false, error: "TMDB request failed" }, {
        status: res.status,
    });
}
