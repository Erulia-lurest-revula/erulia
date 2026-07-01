import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { requireEnv } from "@/lib/env";
import type { Database } from "./types";

/**
 * Dashboard server client — anon key + the owner's session cookies.
 * Every read/write goes through owner-scoped RLS policies (see §4). Use this
 * from server components and route handlers that act on behalf of a signed-in
 * owner.
 */
export async function getServerClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    requireEnv("SUPABASE_URL"),
    requireEnv("SUPABASE_ANON_KEY"),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Called from a Server Component where cookies are read-only.
            // Safe to ignore when session refresh happens in middleware.
          }
        },
      },
    },
  );
}

/**
 * Worker / admin client — SERVICE ROLE key. Bypasses RLS. SERVER-ONLY.
 *
 * Used exclusively by trusted server workers (e.g. the Ledger run route) to
 * write audit rows the owner session could not. The `server-only` import at
 * the top of this module makes importing it into a client bundle a build
 * error, so the service role key can never reach the browser.
 */
export function getAdminClient() {
  return createClient<Database>(
    requireEnv("SUPABASE_URL"),
    requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    },
  );
}
