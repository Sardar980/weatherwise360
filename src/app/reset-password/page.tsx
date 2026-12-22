"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function ResetPasswordPage() {
  const supabase = createClient();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");

    if (password !== confirm) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage("Password updated successfully. Redirecting to login...");
    await supabase.auth.signOut();
    setTimeout(() => router.push("/login"), 1800);
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-10 text-white">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8 shadow-2xl">
        <h1 className="text-2xl font-bold">Set a New Password</h1>
        <p className="mt-2 mb-6 text-sm text-slate-400">Choose a new password for your account.</p>

        <form onSubmit={handleReset} className="space-y-4">
          <input required minLength={6} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password (minimum 6 characters)" className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 outline-none focus:border-blue-500" />
          <input required minLength={6} type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm new password" className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 outline-none focus:border-blue-500" />
          <button disabled={loading} className="w-full rounded-xl bg-blue-600 py-3 font-semibold hover:bg-blue-500 disabled:opacity-50">
            {loading ? "Updating..." : "Update Password"}
          </button>
        </form>

        {message && <p className="mt-5 rounded-lg border border-slate-700 bg-slate-800 p-3 text-center text-sm text-blue-300">{message}</p>}
        <Link href="/login" className="mt-6 block text-center text-sm text-blue-400">Back to Login</Link>
      </div>
    </main>
  );
}
