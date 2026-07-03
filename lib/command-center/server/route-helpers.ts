import "server-only";

/**
 * Shared plumbing for the town API routes: owner-session guard + uniform
 * JSON error handling. Every town endpoint is owner-gated server-side, so
 * `/town` in http mode is auth-protected exactly like the dashboard.
 */

import { NextResponse } from "next/server";
import { getServerClient } from "@/lib/supabase/server";

export interface Owner {
  id: string;
}

/** Returns the signed-in owner, or a 401 response to short-circuit with. */
export async function ownerOr401(): Promise<Owner | NextResponse> {
  const sb = await getServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return { id: user.id };
}

export function isResponse(v: unknown): v is NextResponse {
  return v instanceof NextResponse;
}

/** Runs a producer, returning its JSON or a 500 with the error message. */
export async function jsonOr500<T>(produce: () => Promise<T>): Promise<NextResponse> {
  try {
    return NextResponse.json(await produce());
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
