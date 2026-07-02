import "server-only";
import { NextResponse } from "next/server";
import { getServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/**
 * Magic-link landing. Supabase redirects here with a `?code=` (PKCE); we
 * exchange it for a session cookie, then send the owner to the dashboard.
 * The `${origin}/auth/callback` URL must be whitelisted in Supabase Auth →
 * URL Configuration → Redirect URLs.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await getServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/`);
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
