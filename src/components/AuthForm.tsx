"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { publicEnv } from "@/lib/env";
import { dict } from "@/lib/i18n";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      if (mode === "sign-up") {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setInfo(dict.auth.checkEmail);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        // Reset the splash gate so the welcome shows on this fresh login.
        sessionStorage.removeItem("attent_splash_shown");
        router.push("/");
        router.refresh();
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    sessionStorage.removeItem("attent_splash_shown");
    // Google OAuth also primes calendar access later (§3).
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${publicEnv.appUrl}/auth/callback` },
    });
    if (error) setError(error.message);
  }

  return (
    <div className="app-shell relative">
      {/* Full-bleed hero photo sets the warm, premium tone (§13). */}
      <div className="absolute inset-x-0 top-0 h-[58%] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/moment-breakfast.png" alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-bg/30 via-transparent to-bg" />
      </div>

      <div className="absolute inset-x-0 top-[max(env(safe-area-inset-top),2.5rem)] z-10 text-center">
        <p className="text-xl font-extrabold tracking-[0.02em] text-white">
          Attent<span className="text-terracotta-light">.</span>
        </p>
        <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.28em] text-white/65">
          Thoughtful on autopilot
        </p>
      </div>

      <div className="relative z-10 mt-auto animate-fade-up px-6 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-6">
        <h1 className="text-[30px] font-extrabold leading-[1.08] tracking-[-0.02em]">
          {mode === "sign-in" ? "Welkom terug." : (
            <>Elke dag een reden om <span className="text-terracotta-light">attent</span> te zijn.</>
          )}
        </h1>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3">
          <div>
            <label className="d-label" htmlFor="email">{dict.auth.email}</label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              className="d-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="d-label" htmlFor="password">{dict.auth.password}</label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
              className="d-field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <p className="text-sm font-semibold text-terracotta-light">{error}</p>}
          {info && <p className="text-sm text-mut">{info}</p>}

          <button type="submit" className="d-btn-primary w-full py-4" disabled={busy}>
            {busy ? dict.common.loading : mode === "sign-in" ? dict.auth.signIn : dict.auth.signUp}
          </button>
        </form>

        <button onClick={handleGoogle} className="d-btn-ghost mt-3 w-full py-4">
          {dict.auth.withGoogle}
        </button>

        <p className="mt-5 text-center text-sm text-mut">
          <Link href={mode === "sign-in" ? "/sign-up" : "/sign-in"} className="font-semibold text-fg underline decoration-hair2 underline-offset-2">
            {mode === "sign-in" ? dict.auth.toSignUp : dict.auth.toSignIn}
          </Link>
        </p>
      </div>
    </div>
  );
}
