import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { checkBasicAuth } from "@/lib/admin-auth";

const ADMIN_REALM = 'Basic realm="MAKEPAGEIT Admin", charset="UTF-8"';
const NO_INDEX = "noindex, nofollow, noarchive";

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isAdmin = pathname.startsWith("/admin") || pathname.startsWith("/api/admin");

  if (isAdmin) {
    const result = checkBasicAuth(request.headers.get("authorization"));
    if (result !== "ok") {
      return new NextResponse("Authentication required", {
        status: 401,
        headers: { "WWW-Authenticate": ADMIN_REALM, "X-Robots-Tag": NO_INDEX },
      });
    }
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  // Private client previews and the admin: keep every search engine out, even if a link leaks.
  // (noindex is not access control; admin auth is enforced above and again in each handler/page.)
  if (isAdmin || pathname.startsWith("/preview")) {
    response.headers.set("X-Robots-Tag", NO_INDEX);
  }
  return response;
}

export const config = {
  matcher: [
    // Admin paths are listed on their own so they are never skipped. The
    // general pattern below excludes any path containing a dot (static files),
    // which used to let /api/admin/customers/x.y through without auth.
    "/admin",
    "/admin/:path*",
    "/api/admin/:path*",
    "/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};
