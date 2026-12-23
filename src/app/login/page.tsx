"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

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
    mode === "signup" ? "Create your account" :
    mode === "forgot" ? "Reset your password" :
    "Welcome back";

  return (
    <main className="relative z-10 min-h-screen flex items-center justify-center bg-slate-950 px-4 py-10 text-white">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8 shadow-2xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-2xl">☀</div>
          <h1 className="text-3xl font-bold">WeatherWise 360</h1>
          <p className="mt-2 text-sm text-slate-400">{heading}</p>
        </div>

        {mode !== "forgot" && (
          <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-800 p-1">
            <button type="button" onClick={() => { setMode("login"); setMessage(""); }} className={`rounded-lg py-2 text-sm font-semibold ${mode === "login" ? "bg-blue-600 text-white" : "text-slate-400"}`}>
              Login
            </button>
            <button type="button" onClick={() => { setMode("signup"); setMessage(""); }} className={`rounded-lg py-2 text-sm font-semibold ${mode === "signup" ? "bg-blue-600 text-white" : "text-slate-400"}`}>
              Sign Up
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <label className="mb-2 block text-sm text-slate-300">Full name</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 outline-none focus:border-blue-500" />
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm text-slate-300">Email address</label>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 outline-none focus:border-blue-500" />
          </div>

          {mode !== "forgot" && (
            <div>
              <label className="mb-2 block text-sm text-slate-300">Password</label>
              <input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 outline-none focus:border-blue-500" />
            </div>
          )}

          {mode === "login" && (
            <div className="text-right">
              <button type="button" onClick={() => { setMode("forgot"); setMessage(""); }} className="text-sm text-blue-400 hover:text-blue-300">
                Forgot password?
              </button>
            </div>
          )}

          <button disabled={loading} type="submit" className="w-full rounded-xl bg-blue-600 py-3 font-semibold transition hover:bg-blue-500 disabled:opacity-50">
            {loading ? "Please wait..." : mode === "forgot" ? "Send Reset Link" : mode === "signup" ? "Create Account" : "Login"}
          </button>
        </form>

        {mode === "forgot" && (
          <button onClick={() => { setMode("login"); setMessage(""); }} className="mt-4 w-full text-sm text-slate-400 hover:text-white">
            Back to Login
          </button>
        )}

        {mode !== "forgot" && (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
              <div className="h-px flex-1 bg-slate-700" /> OR <div className="h-px flex-1 bg-slate-700" />
            </div>
            <button onClick={handleGoogleLogin} disabled={loading} className="w-full rounded-xl border border-slate-700 bg-slate-800 py-3 font-semibold hover:bg-slate-700 disabled:opacity-50">
              Continue with Google
            </button>
          </>
        )}

        {message && (
          <p className="mt-5 rounded-lg border border-slate-700 bg-slate-800 p-3 text-center text-sm text-blue-300">
            {message}
          </p>
        )}

        <p className="mt-6 text-center text-xs text-slate-500">
          Your weather dashboard, all in one place.
        </p>
      </div>
    </main>
  );
}
