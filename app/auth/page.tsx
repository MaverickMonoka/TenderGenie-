"use client";

import Link from "next/link";
import Brand from "@/components/Brand";
import { ArrowLeft, Mail, ShieldCheck, Smartphone } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { normalizePhone, isSmsCode } from "@/lib/auth-phone";

type Mode = "signin" | "signup";
type Method = "email" | "phone";
type Pending = "email" | "sms" | "verify" | "google" | "resend-email" | null;

// Check the public Auth settings before redirecting to an unavailable provider.
// This uses only the same publishable key already used by the browser client.
async function providerEnabled(provider: "google" | "phone") {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Sign-in is not currently configured.");
  const response = await fetch(new URL("/auth/v1/settings", url), {
    headers: { apikey: key },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Unable to check sign-in availability. Try again or use email.");
  const settings = await response.json();
  if (settings.external?.[provider] !== true) {
    throw new Error(provider === "google"
      ? "Google sign-in is not enabled yet. You can continue with email."
      : "SMS sign-in is not enabled yet. You can continue with email.");
  }
}

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [method, setMethod] = useState<Method>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [sentPhone, setSentPhone] = useState("");
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [pending, setPending] = useState<Pending>(null);
  const [message, setMessage] = useState("");
  const busy = pending !== null;

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown(value => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  function resetVerification() {
    setSentPhone("");
    setCode("");
    setMessage("");
  }

  function openWorkspace(path = "/dashboard") {
    router.push(path);
    router.refresh();
  }

  async function resendConfirmation() {
    if (!email.trim() || busy) return;
    setPending("resend-email");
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
      setPending(null);
    }
  }

  async function googleSignIn() {
    if (busy) return;
    setPending("google");
    setMessage("");
    try {
      await providerEnabled("google");
      const { error } = await getSupabaseBrowserClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
      // Keep controls disabled while the browser navigates to Google.
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Google sign-in failed. Please try again.");
      setPending(null);
    }
  }

  async function sendSms() {
    if (busy || cooldown > 0) return;
    const number = sentPhone || normalizePhone(phone);
    if (!number) {
      setMessage("Enter a valid cell phone number, such as 082 123 4567 or +27 82 123 4567.");
      return;
    }
    setPending("sms");
    setMessage("");
    try {
      await providerEnabled("phone");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "SMS sign-in is unavailable. Try again later.");
      setPending(null);
      return;
    }
    try {
      const { error } = await getSupabaseBrowserClient().auth.signInWithOtp({
        phone: number,
        options: { channel: "sms", shouldCreateUser: mode === "signup" },
      });
      if (error) throw error;
      setSentPhone(number);
      setCode("");
      setCooldown(60);
      setMessage("Verification code requested. Check your SMS messages.");
    } catch {
      // Do not reveal whether a phone number belongs to an existing account.
      setMessage("Unable to send a code. Check the number, select Create account if you are new, or try again later.");
      setCooldown(60);
    } finally {
      setPending(null);
    }
  }

  async function verifySms() {
    if (busy || !sentPhone || !isSmsCode(code)) return;
    setPending("verify");
    setMessage("");
    try {
      const { data, error } = await getSupabaseBrowserClient().auth.verifyOtp({
        phone: sentPhone, token: code, type: "sms",
      });
      if (error || !data.session || !data.user) throw new Error("Invalid or expired verification code");
      openWorkspace(mode === "signup" ? "/dashboard/company" : "/dashboard");
    } catch {
      setMessage("We couldn't verify that code. Check it or request a new one.");
    } finally {
      setPending(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (method === "phone") {
      if (sentPhone) await verifySms();
      else await sendSms();
      return;
    }
    setPending("email");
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
          const { error: companyError } = await supabase.from("companies").insert({
            name: companyName.trim(), created_by: data.user.id,
          });
          if (companyError) {
            openWorkspace("/dashboard/company");
            return;
          }
        }
        openWorkspace();
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      openWorkspace();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Authentication failed. Please try again.");
    } finally {
      setPending(null);
    }
  }

  return (
    <main className="tg-auth">
      <div className="tg-auth-wrap">
        <div className="tg-auth-brand"><Brand/><Link href="/" className="tg-auth-back"><ArrowLeft size={16}/> Home</Link></div>
        <section className="tg-auth-card">
          <p className="tg-auth-secure"><ShieldCheck size={16}/> Secure workspace</p>
          <h1 className="mt-3 text-3xl font-extrabold">{mode === "signin" ? "Sign in" : "Create your account"}</h1>
          <p className="mt-2 text-sm text-slate-600">Access your TenderGenie workspace with email, your cell phone or Google.</p>
          <div className="mt-6 grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm" role="group" aria-label="Account action">
            {(["signin", "signup"] as const).map(value => (
              <button key={value} type="button" disabled={busy} aria-pressed={mode === value} onClick={() => { setMode(value); resetVerification(); }} className={`rounded-md px-3 py-2 font-semibold disabled:opacity-60 ${mode === value ? "bg-white shadow" : "text-slate-500"}`}>{value === "signin" ? "Sign in" : "Create account"}</button>
            ))}
          </div>
          <button type="button" disabled={busy} onClick={googleSignIn} className="tg-google-button mt-5 w-full">
            <svg className="tg-google-icon" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#4285F4" d="M43.6 24.5c0-1.5-.1-2.9-.4-4.3H24v8.1h11c-.5 2.6-2 4.8-4.2 6.3v5.2h6.8c4-3.7 6-9 6-15.3z"/>
              <path fill="#34A853" d="M24 44c5.6 0 10.2-1.9 13.6-5.2l-6.8-5.2c-1.9 1.3-4.2 2-6.8 2-5.4 0-10-3.7-11.6-8.6H5.4v5.4C8.8 39.3 15.8 44 24 44z"/>
              <path fill="#FBBC05" d="M12.4 27c-.4-1.3-.6-2.6-.6-4s.2-2.7.6-4v-5.4H5.4C4.5 16.6 4 19.7 4 23s.5 6.4 1.4 9.4z"/>
              <path fill="#EA4335" d="M24 10.4c3 0 5.6 1 7.7 3l5.8-5.8C34 4.3 29.5 2 24 2 15.8 2 8.8 6.7 5.4 13.6l7 5.4c1.6-4.9 6.2-8.6 11.6-8.6z"/>
            </svg>
            {pending === "google" ? "Connecting to Google…" : "Continue with Google"}
          </button>
          <div className="tg-auth-divider"><span/>or continue with<span/></div>
          <div className="tg-auth-methods" role="group" aria-label="Sign-in method">
            <button disabled={busy} type="button" aria-pressed={method === "email"} onClick={() => { setMethod("email"); resetVerification(); }}><Mail size={17} aria-hidden="true"/> Email</button>
            <button disabled={busy} type="button" aria-pressed={method === "phone"} onClick={() => { setMethod("phone"); resetVerification(); }}><Smartphone size={17} aria-hidden="true"/> Cell phone</button>
          </div>
          <form className="mt-5 space-y-4" onSubmit={submit}>
            {method === "email" ? <>
              {mode === "signup" && <label className="block text-sm font-semibold">Company name (optional)
                <input disabled={busy} value={companyName} onChange={e => setCompanyName(e.target.value)} maxLength={160} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-3 font-normal outline-none focus:border-blue-600" placeholder="Registered business name" />
              </label>}
              <label className="block text-sm font-semibold">Email address
                <input disabled={busy} type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-3 font-normal outline-none focus:border-blue-600" placeholder="you@company.co.za" />
              </label>
              <label className="block text-sm font-semibold">Password
                <input disabled={busy} type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} required minLength={8} value={password} onChange={e => setPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-3 font-normal outline-none focus:border-blue-600" placeholder="At least 8 characters" />
              </label>
              <button disabled={busy} className="tg-primary w-full disabled:opacity-60">{pending === "email" ? "Please wait…" : mode === "signin" ? "Sign in securely" : "Create account"}</button>
            </> : sentPhone ? <>
              <p className="text-sm text-slate-600">Enter the six-digit SMS code for <strong>{sentPhone}</strong>.</p>
              <label className="block text-sm font-semibold">Verification code
                <input disabled={busy} type="text" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-3 text-center text-xl tracking-[0.25em] outline-none focus:border-blue-600" placeholder="000000" />
              </label>
              <button disabled={busy || !isSmsCode(code)} className="tg-primary w-full disabled:opacity-60">{pending === "verify" ? "Verifying…" : mode === "signup" ? "Verify & create account" : "Verify & sign in"}</button>
              <div className="flex flex-wrap justify-between gap-3 text-sm font-semibold">
                <button type="button" disabled={busy} onClick={resetVerification} className="text-blue-700 underline disabled:opacity-50">Change number</button>
                <button type="button" disabled={busy || cooldown > 0} onClick={sendSms} className="text-blue-700 underline disabled:opacity-50">{pending === "sms" ? "Requesting…" : cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}</button>
              </div>
            </> : <>
              <label className="block text-sm font-semibold">Cell phone number
                <input type="tel" autoComplete="tel" required disabled={busy} maxLength={32} value={phone} onChange={e => setPhone(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-3 font-normal outline-none focus:border-blue-600" placeholder="082 123 4567" />
              </label>
              <p className="text-xs text-slate-600">Use a South African number or include your international country code. No password required.</p>
              <button disabled={busy || cooldown > 0} className="tg-primary w-full disabled:opacity-60">{pending === "sms" ? "Requesting code…" : cooldown > 0 ? `Try again in ${cooldown}s` : "Send SMS code"}</button>
            </>}
          </form>
          {method === "email" && <button type="button" disabled={busy || !email.trim()} onClick={resendConfirmation} className="mt-4 text-sm font-semibold text-blue-700 underline disabled:opacity-50">{pending === "resend-email" ? "Requesting confirmation…" : "Resend confirmation email"}</button>}
          {message && <p role="status" className="mt-4 rounded-lg bg-slate-100 p-3 text-sm text-slate-700">{message}</p>}
          <p className="mt-5 text-xs leading-5 text-slate-500">New to TenderGenie? Create your company profile after verifying your account. Keep passwords and verification codes private.</p>
        </section>
      </div>
    </main>
  );
}
