"use client";

import Link from "next/link";
import Brand from "@/components/Brand";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [resending, setResending] = useState(false);

  async function resendConfirmation() {
    if (!email.trim() || resending || busy) return;
    setResending(true);
    setMessage("");
    try {
      const { error } = await getSupabaseBrowserClient().auth.resend({
        type: "signup",
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
      setMessage("If your account is awaiting confirmation, a new confirmation email has been requested. Check your inbox and spam folder.");
    } catch {
      setMessage("Unable to request a confirmation email. Check your address and try again later.");
    } finally {
      setResending(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const supabase = getSupabaseBrowserClient();
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) throw error;
        if (!data.session) {
          setMessage("Account created. Check your email to confirm your address, then sign in. Create your company profile after signing in.");
          return;
        }
        if (!data.user) throw new Error("Authentication returned no user. Please sign in again.");
        if (companyName.trim()) {
          const { error: companyError } = await supabase.rpc("create_company_workspace", {
            p_name: companyName.trim(),
            p_cidb: null,
            p_province: null,
          });
          if (companyError) {
            // The auth account is already created; do not suggest creating it again.
            router.push("/dashboard/company");
            router.refresh();
            return;
          }
        }
        router.push("/dashboard");
        router.refresh();
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Authentication failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="tg-auth">
      <div className="tg-auth-wrap">
        <div className="tg-auth-brand"><Brand/><Link href="/" className="tg-auth-back"><ArrowLeft size={16}/> Home</Link></div>
        <section className="tg-auth-card">
          <p className="tg-auth-secure"><ShieldCheck size={16}/> Secure workspace</p>
          <h1 className="mt-3 text-3xl font-extrabold">{mode === "signin" ? "Sign in" : "Create your account"}</h1>
          <p className="mt-2 text-sm text-slate-600">Your company documents and tender records stay behind authenticated, company-scoped access controls.</p>
          <div className="mt-6 grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm">
            <button type="button" onClick={() => {setMode("signin");setMessage("");}} className={`rounded-md px-3 py-2 font-semibold ${mode === "signin" ? "bg-white shadow" : "text-slate-500"}`}>Sign in</button>
            <button type="button" onClick={() => {setMode("signup");setMessage("");}} className={`rounded-md px-3 py-2 font-semibold ${mode === "signup" ? "bg-white shadow" : "text-slate-500"}`}>Create account</button>
          </div>
          <form className="mt-6 space-y-4" onSubmit={submit}>
            {mode === "signup" && <label className="block text-sm font-semibold">Company name (optional)
              <input value={companyName} onChange={e => setCompanyName(e.target.value)} maxLength={160} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-3 font-normal outline-none focus:border-blue-600" placeholder="Registered business name" />
            </label>}
            <label className="block text-sm font-semibold">Email address
              <input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-3 font-normal outline-none focus:border-blue-600" placeholder="you@company.co.za" />
            </label>
            <label className="block text-sm font-semibold">Password
              <input type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} required minLength={8} value={password} onChange={e => setPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-3 font-normal outline-none focus:border-blue-600" placeholder="At least 8 characters" />
            </label>
            <button disabled={busy} className="tg-primary w-full disabled:opacity-60">{busy ? "Please wait…" : mode === "signin" ? "Sign in securely" : "Create account"}</button>
          </form>
          <button type="button" disabled={busy || resending || !email.trim()} onClick={resendConfirmation} className="mt-4 text-sm font-semibold text-blue-700 underline disabled:opacity-50">{resending ? "Requesting confirmation…" : "Resend confirmation email"}</button>
          {message && <p role="status" className="mt-4 rounded-lg bg-slate-100 p-3 text-sm text-slate-700">{message}</p>}
          <p className="mt-5 text-xs leading-5 text-slate-500">Account creation depends on the configured Supabase Auth project and email confirmation settings. Never upload passwords or API keys as tender documents.</p>
        </section>
      </div>
    </main>
  );
}
