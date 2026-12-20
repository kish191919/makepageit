import { NextResponse } from "next/server";
import { H15_PRIME_URL, parsePrimeCsv } from "@/lib/primeRate";

// Current US prime rate for client sites (first used by the Vineyard Consulting mockup).
// Fetched from the Federal Reserve at most twice a day; the page hides the figure when this returns null.
const HALF_DAY = 43200;

export async function GET() {
  try {
    const res = await fetch(H15_PRIME_URL, { next: { revalidate: HALF_DAY }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`H.15 download returned ${res.status}`);
    const prime = parsePrimeCsv(await res.text());
    if (!prime) throw new Error("no prime rate in the H.15 CSV");
    return NextResponse.json(prime, {
      headers: { "Cache-Control": `public, s-maxage=${HALF_DAY}, stale-while-revalidate=86400` },
    });
  } catch (err) {
    console.error("[prime-rate]", err);
    return NextResponse.json(null, { status: 503, headers: { "Cache-Control": "public, s-maxage=600" } });
  }
}
