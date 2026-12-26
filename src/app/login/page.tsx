"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const supabase = createClient();
  const router = useRouter();

  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setMessage("Password reset link sent. Please check your email.");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name },
            emailRedirectTo: `${window.location.origin}/login`,
          },
        });
        if (error) throw error;

        setMessage(
          data.session
            ? "Account created successfully!"
            : "Account created. Please confirm your email before logging in."
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;

        router.push("/");
        router.refresh();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/` },
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
    }
  }

  const heading =
    mode === "signup"
      ? "Create your WeatherWise 360 account"
      : mode === "forgot"
      ? "Reset your account password"
      : "Sign in to your global weather intelligence";

  return (
    <main className="relative z-10 flex min-h-dvh items-center justify-center bg-[#060f22]/90 px-4 py-8 text-white backdrop-blur-md">
      <div className="w-full max-w-md rounded-3xl border border-sky-400/20 bg-slate-950/90 p-6 shadow-2xl sm:p-8">
        <div className="mb-4 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/[.04] px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft size={14} /> Dashboard
          </Link>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-200">
            <ShieldCheck size={12} /> Secure Auth
          </span>
        </div>

        <div className="mb-7 text-center">
          <div className="mx-auto mb-3.5 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-sky-400/35 bg-slate-900 shadow-lg shadow-sky-500/20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/weatherwise360-logo.svg"
              alt="WEATHERWISE 360 logo"
              className="h-full w-full object-contain"
            />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            WEATHERWISE <span className="text-sky-400">360</span>
          </h1>
          <p className="mt-1.5 text-xs text-slate-400 sm:text-sm">{heading}</p>
        </div>

        {mode !== "forgot" && (
          <div className="mb-6 grid grid-cols-2 rounded-xl border border-white/10 bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setMessage("");
              }}
              className={`min-h-[40px] rounded-lg py-2 text-sm font-semibold transition ${
                mode === "login" ? "bg-sky-500 text-slate-950" : "text-slate-400 hover:text-white"
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setMessage("");
              }}
              className={`min-h-[40px] rounded-lg py-2 text-sm font-semibold transition ${
                mode === "signup" ? "bg-sky-500 text-slate-950" : "text-slate-400 hover:text-white"
              }`}
            >
              Sign Up
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Full name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-sky-400"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Email address
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-sky-400"
            />
          </div>

          {mode !== "forgot" && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Password</label>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-sky-400"
              />
            </div>
          )}

          {mode === "login" && (
            <div className="text-right">
              <button
                type="button"
                onClick={() => {
                  setMode("forgot");
                  setMessage("");
                }}
                className="text-xs font-semibold text-sky-400 hover:text-sky-300"
              >
                Forgot password?
              </button>
            </div>
          )}

          <button
            disabled={loading}
            type="submit"
            className="min-h-[46px] w-full rounded-xl bg-sky-500 py-3 text-sm font-bold text-slate-950 transition hover:bg-sky-400 disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : mode === "forgot"
              ? "Send Reset Link"
              : mode === "signup"
              ? "Create Account"
              : "Login"}
          </button>
        </form>

        {mode === "forgot" && (
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setMessage("");
            }}
            className="mt-4 min-h-[40px] w-full text-sm text-slate-400 hover:text-white"
          >
            Back to Login
          </button>
        )}

        {mode !== "forgot" && (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
              <div className="h-px flex-1 bg-slate-800" /> OR{" "}
              <div className="h-px flex-1 bg-slate-800" />
            </div>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="min-h-[46px] w-full rounded-xl border border-slate-700 bg-slate-900 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              Continue with Google
            </button>
          </>
        )}

        {message && (
          <p className="mt-5 rounded-xl border border-sky-400/30 bg-sky-500/10 p-3 text-center text-xs text-sky-200 sm:text-sm">
            {message}
          </p>
        )}

        <div className="mt-6 border-t border-white/10 pt-4 text-center">
          <p className="text-[10px] font-semibold tracking-wider text-amber-300/90">
            CREATED BY SARDAR MOBEEN • MOBEEN DIGITAL SOLUTIONS
          </p>
        </div>
      </div>
    </main>
  );
}
