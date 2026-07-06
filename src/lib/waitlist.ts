/**
 * Founding-member waitlist — the site's one live backend call.
 *
 * Posts an email into the Supabase `waitlist` table via PostgREST. The key
 * below is a *publishable* key: it is designed to be shipped in client code,
 * and access is governed by row-level security on the table. To point at a
 * different project, edit these two constants.
 */
const SUPABASE_URL = 'https://vxgfkznpifofczfwsbke.supabase.co';
const SUPABASE_KEY = 'sb_publishable_U0geeHlgyfvfbL-ZX8XCIg_CBOebj5M';

export type WaitlistResult =
  | { ok: true }
  | { ok: 'duplicate' }
  | { ok: false; message: string };

/** Insert one email into the waitlist. Assumes a `waitlist` table with an
 *  `email` column and an RLS policy permitting inserts by the anon role. */
export async function joinWaitlist(email: string): Promise<WaitlistResult> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/waitlist`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ email }),
    });

    if (res.ok) return { ok: true };
    // 409 = unique-constraint violation → already signed up.
    if (res.status === 409) return { ok: 'duplicate' };

    const detail = await res.text();
    return { ok: false, message: detail || `Request failed (${res.status})` };
  } catch {
    return { ok: false, message: 'Network error — please try again.' };
  }
}
