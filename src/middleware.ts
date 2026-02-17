import { NextRequest, NextResponse } from "next/server";

// ============================================
// Next.js Middleware
// ============================================
// Handles:
// 1. Auth check (redirect to login if not authenticated)
// 2. Root "/" redirect to lab path or admin
// 3. /admin protection (platform_owner only)
// 4. /[labSlug] access check
// ============================================

const PUBLIC_PATHS = [
    "/handler",
    "/_next",
    "/favicon.ico",
    "/forbidden",
    "/api",
];

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // 1. Allow public paths
    if (PUBLIC_PATHS.some((path) => pathname.startsWith(path))) {
        return NextResponse.next();
    }
    // 2. Check authentication via Stack-Auth cookie
    // Stack-Auth stores the session in cookies. We check for the presence
    // of the access token cookie. Deep validation happens in server components.
    const hasSession =
        request.cookies.has("stack-access") ||
        request.cookies.has("stack-access-token") ||
        request.cookies.has("__stack-access-token");

    if (!hasSession) {
        const signInUrl = new URL("/handler/sign-in", request.url);
        signInUrl.searchParams.set("after_auth_return_to", pathname);
        return NextResponse.redirect(signInUrl);
    }

    // For paths that need metadata checks (root redirect, admin, lab access),
    // we do the full validation in the respective layout.tsx server components.
    // The middleware only guards against unauthenticated access.
    // This is because middleware runs on the Edge and can't reliably call
    // Stack-Auth's full API. The server-side guards handle the rest.

    return NextResponse.next();
}

export const config = {
    matcher: [
        /*
         * Match all request paths except:
         * - _next/static (static files)
         * - _next/image (image optimization)
         * - favicon.ico (favicon)
         * - public folder
         */
        "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
    ],
};
