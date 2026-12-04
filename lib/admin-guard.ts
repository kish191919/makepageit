import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { checkBasicAuth } from "@/lib/admin-auth";

// Second layer behind middleware.ts. Middleware can be skipped (matcher gaps,
// framework bugs such as CVE-2025-29927), so every admin entry point checks
// credentials itself instead of trusting that middleware already ran.

const ADMIN_REALM = 'Basic realm="MAKEPAGEIT Admin", charset="UTF-8"';
export const ADMIN_ROBOTS = "noindex, nofollow, noarchive";
const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function deny(status: number, message: string, extra?: Record<string, string>) {
  return NextResponse.json(
    { error: message },
    { status, headers: { "X-Robots-Tag": ADMIN_ROBOTS, "Cache-Control": "no-store", ...extra } }
  );
}

/**
 * Call first in every /api/admin handler: `const denied = guardAdminApi(request); if (denied) return denied;`
 * - Basic Auth on every method.
 * - For writes: same-origin only (blocks CSRF riding on the browser's cached
 *   Basic Auth credentials) and a JSON body (cross-site forms cannot send one
 *   without a CORS preflight, which this API never approves).
 */
export function guardAdminApi(request: Request): NextResponse | null {
  if (checkBasicAuth(request.headers.get("authorization")) !== "ok") {
    return deny(401, "Authentication required", { "WWW-Authenticate": ADMIN_REALM });
  }

  if (!MUTATING.has(request.method.toUpperCase())) return null;

  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return deny(403, "Cross-site request blocked");
  }

  const origin = request.headers.get("origin");
  if (origin) {
    let originHost: string;
    try {
      originHost = new URL(origin).host;
    } catch {
      return deny(403, "Cross-site request blocked");
    }
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    if (!host || originHost.toLowerCase() !== host.toLowerCase()) {
      return deny(403, "Cross-site request blocked");
    }
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    return deny(415, "Content-Type must be application/json");
  }

  return null;
}

/**
 * Call first in every /admin layout and page. Middleware still shows the
 * browser's login prompt; this only stops rendering if it was bypassed.
 */
export async function requireAdminPage(): Promise<void> {
  if (checkBasicAuth((await headers()).get("authorization")) !== "ok") notFound();
}
