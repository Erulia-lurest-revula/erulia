import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  // The town view skips the session check ONLY when mock mode is explicitly
  // configured (client-side fixture data, no Supabase) and never in
  // production — next.config.mjs additionally refuses to build prod with a
  // non-http provider. Missing/unset env → auth enforced (fail closed).
  if (
    request.nextUrl.pathname.startsWith("/town") &&
    process.env.NEXT_PUBLIC_CC_PROVIDER === "mock" &&
    process.env.NODE_ENV !== "production"
  ) {
    return NextResponse.next();
  }
  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * All paths except static assets and image files. /api is matched (so the
     * session cookie is refreshed) but never redirected — see updateSession.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
