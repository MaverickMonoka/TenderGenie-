"use client";

import Link from "next/link";
import Brand from "@/components/Brand";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Completing secure sign-in…");

  useEffect(() => {
    let active = true;
    async function complete() {
      try {
        // The shared browser client automatically detects implicit URL fragments
        // and supported PKCE redirects. Do not require a code or exchange it twice.
        const query = new URLSearchParams(window.location.search);
        const fragment = new URLSearchParams(window.location.hash.slice(1));
        if (query.has("error") || query.has("error_code") || fragment.has("error") || fragment.has("error_code")) {
          throw new Error("This sign-in or confirmation link is invalid or expired. Return to sign in and try again.");
        }
        const supabase = getSupabaseBrowserClient();
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error || !user) {
          throw new Error("No authenticated session was found. If confirming your email, it may already be confirmed. Return to sign in and try again.");
        }
        if (!active) return;
        setMessage("Sign-in complete. Opening your workspace…");
        router.replace("/dashboard");
        router.refresh();
      } catch (e) {
        if (active) setMessage(e instanceof Error ? e.message : "Unable to complete sign-in.");
      }
    }
    complete();
    return () => { active = false; };
  }, [router]);

  return <main className="tg-auth"><div className="tg-auth-wrap"><div className="tg-auth-brand"><Brand/></div><section className="tg-auth-card">
    <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">TenderGenie secure access</p>
    <h1 className="mt-3 text-2xl font-extrabold">Completing secure sign-in</h1>
    <p role="status" className="mt-4 text-slate-600">{message}</p>
    <Link href="/auth" className="mt-6 inline-block font-semibold text-blue-700 underline">Return to sign in</Link>
  </section></div></main>;
}
