"use client";

import Link from "next/link";
import Brand from "@/components/Brand";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Confirming your email address…");

  useEffect(() => {
    let active = true;
    async function complete() {
      try {
        // The shared browser client automatically detects implicit URL fragments
        // and supported PKCE redirects. Do not require a code or exchange it twice.
        const query = new URLSearchParams(window.location.search);
        const fragment = new URLSearchParams(window.location.hash.slice(1));
        if (query.has("error") || query.has("error_code") || fragment.has("error") || fragment.has("error_code")) {
          throw new Error("This confirmation link is invalid or expired. Return to sign in to request a new email.");
        }
        const supabase = getSupabaseBrowserClient();
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error || !user) {
          throw new Error("Your email may already be confirmed, or this link has expired. Sign in with your email and password, or request a new confirmation email.");
        }
        if (!active) return;
        setMessage("Email confirmed. Opening your workspace…");
        router.replace("/dashboard");
        router.refresh();
      } catch (e) {
        if (active) setMessage(e instanceof Error ? e.message : "Unable to complete email confirmation.");
      }
    }
    complete();
    return () => { active = false; };
  }, [router]);

  return <main className="tg-auth"><div className="tg-auth-wrap"><div className="tg-auth-brand"><Brand/></div><section className="tg-auth-card">
    <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">TenderGenie secure access</p>
    <h1 className="mt-3 text-2xl font-extrabold">Email confirmation</h1>
    <p role="status" className="mt-4 text-slate-600">{message}</p>
    <Link href="/auth" className="mt-6 inline-block font-semibold text-blue-700 underline">Return to sign in</Link>
  </section></div></main>;
}
