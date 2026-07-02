"use client";

import { useState, type FormEvent } from "react";
import { getBrowserClient } from "@/lib/supabase/client";
import "@/components/command-center/command-center.css";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = getBrowserClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        // Owner is created manually in Supabase; public signups are disabled.
        shouldCreateUser: false,
      },
    });
    setLoading(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  return (
    <main className="ec-login">
      <div className="ec-login__card">
        <div className="ec-brand">
          <div className="ec-brand__name">ERULIA</div>
          <div className="ec-brand__sub">COMMAND CENTER · sign in</div>
        </div>

        {sent ? (
          <p className="ec-login__msg ok">
            Check your email for a magic link. Open it on this device to sign in.
          </p>
        ) : (
          <form onSubmit={onSubmit}>
            <input
              className="ec-login__field"
              type="email"
              required
              autoComplete="email"
              placeholder="owner@email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-label="Email address"
            />
            <button className="ec-btn" type="submit" disabled={loading || !email}>
              {loading ? "Sending…" : "Email me a magic link"}
            </button>
            {error && <p className="ec-login__msg err">{error}</p>}
          </form>
        )}
      </div>
    </main>
  );
}
