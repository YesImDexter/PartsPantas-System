import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/tokens";

// Gate every page and API route behind the session cookie, except /login,
// the login endpoint itself, the Telegram webhook (Telegram has its own
// secret check) and the shop quote form (its token is the access control).
const PUBLIC_PATHS = [
  "/login",
  "/api/auth/login",
  "/api/telegram",
  "/quote",
  "/api/quote",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isPublic = PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(p + "/")
  );
  if (isPublic) return NextResponse.next();

  if (!(await verifySessionToken(request.cookies.get("pp_session")?.value))) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icon.png|apple-icon.png|logo.png).*)"],
};
