"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Users, UserCheck, UserX, Search, RefreshCw, ShieldCheck,
  Pencil, Ban, CheckCircle, Trash2, Mail, Calendar, Clock
} from "lucide-react";

type AdminUser = {
  id: string;
  email: string | null;
  full_name: string | null;
  role: string;
  is_blocked: boolean;
  created_at: string;
  last_sign_in_at: string | null;
};

const OWNER = "sardarmobeen681@gmail.com";

function date(value: string | null) {
  if (!value) return "Never";
  return new Date(value).toLocaleString();
}

export default function AdminDashboard() {
  const supabase = useMemo(() => createClient(), []);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      setError("Please sign in again.");
      setLoading(false);
      return;
    }
    const { data: allowed, error: adminError } = await supabase.rpc("is_current_user_admin");
    if (adminError || allowed !== true) {
      setError("Admin access could not be verified.");
      setLoading(false);
      return;
    }
    const { data, error: listError } = await supabase.rpc("admin_list_users");
    if (listError) setError(listError.message);
    else setUsers((data ?? []) as AdminUser[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { void loadUsers(); }, [loadUsers]);

  const filtered = users.filter((u) =>
    [u.full_name, u.email].some((v) => (v ?? "").toLowerCase().includes(search.toLowerCase()))
  );

  async function perform(id: string, action: () => Promise<{ error: { message: string } | null }>, success: string) {
    setBusy(id);
    setError("");
    setNotice("");
    const result = await action();
    if (result.error) setError(result.error.message);
    else {
      setNotice(success);
      await loadUsers();
    }
    setBusy(null);
  }

  async function editName(user: AdminUser) {
    if (user.role === "admin") return;
    const name = window.prompt("Enter the user's new full name:", user.full_name ?? "");
    if (name === null) return;
    await perform(user.id,
      async () => {
        const { error } = await supabase.rpc("admin_update_user_name", {
          p_user_id: user.id, p_full_name: name
        });
        return { error };
      }, "User name updated.");
  }

  async function toggleBlock(user: AdminUser) {
    if (user.role === "admin") return;
    const action = user.is_blocked ? "unblock" : "block";
    if (!window.confirm(`Are you sure you want to ${action} ${user.email}?`)) return;
    await perform(user.id,
      async () => {
        const { error } = await supabase.rpc("admin_set_user_blocked", {
          p_user_id: user.id, p_blocked: !user.is_blocked
        });
        return { error };
      }, `User ${action}ed successfully.`);
  }

  async function deleteUser(user: AdminUser) {
    if (user.role === "admin") return;
    if (!window.confirm(`Permanently delete ${user.email}? This cannot be undone.`)) return;
    await perform(user.id,
      async () => {
        const { error } = await supabase.rpc("admin_delete_user", {
          p_user_id: user.id
        });
        return { error };
      }, "User account deleted.");
  }

  const active = users.filter((u) => !u.is_blocked).length;
  const blocked = users.filter((u) => u.is_blocked).length;

  return (
    <main className="weather-shell min-h-screen p-4 sm:p-7">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-indigo-300">
              <ShieldCheck size={17} /> WEATHERWISE 360 / CONTROL CENTER
            </div>
            <h1 className="text-3xl font-bold text-white sm:text-4xl">Admin Dashboard</h1>
            <p className="mt-2 text-sm text-slate-400">Manage registered accounts and platform access.</p>
          </div>
          <button onClick={() => void loadUsers()} disabled={loading}
            className="primary-btn flex items-center gap-2 disabled:opacity-50">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        </header>

        {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">{error}</div>}
        {notice && <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">{notice}</div>}

        <section className="weather-grid">
          <Metric icon={<Users />} label="Total users" value={users.length} />
          <Metric icon={<UserCheck />} label="Active users" value={active} />
          <Metric icon={<UserX />} label="Blocked users" value={blocked} />
          <Metric icon={<ShieldCheck />} label="Administrators" value={users.filter(u => u.role === "admin").length} />
        </section>

        <section className="panel overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-white/10 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div>
              <h2 className="text-lg font-semibold text-white">User management</h2>
              <p className="text-xs text-slate-400">{filtered.length} accounts shown</p>
            </div>
            <div className="relative w-full sm:max-w-sm">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search name or email..." className="search-box w-full rounded-xl py-3 pl-10 pr-3 text-sm" />
            </div>
          </div>

          {loading ? (
            <div className="p-10 text-center text-slate-400">Loading accounts...</div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-slate-400">No users found.</div>
          ) : (
            <div className="divide-y divide-white/10">
              {filtered.map(user => {
                const owner = user.email?.toLowerCase() === OWNER;
                const protectedAdmin = user.role === "admin" || owner;
                return (
                  <article key={user.id} className="flex flex-col gap-4 p-4 sm:p-5">
                    <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="break-all font-semibold text-white">{user.full_name || "Unnamed user"}</h3>
                          <span className={`rounded-full px-2.5 py-1 text-xs ${user.role === "admin" ? "bg-indigo-500/20 text-indigo-300" : "bg-slate-700/60 text-slate-300"}`}>
                            {user.role}
                          </span>
                          {user.is_blocked && <span className="rounded-full bg-red-500/15 px-2.5 py-1 text-xs text-red-300">Blocked</span>}
                          {owner && <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs text-amber-300">Owner</span>}
                        </div>
                        <p className="mt-1 flex items-center gap-2 break-all text-sm text-slate-400"><Mail size={14} />{user.email || "No email"}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {!protectedAdmin && <>
                          <button disabled={busy === user.id} onClick={() => void editName(user)}
                            className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-200 hover:bg-white/10 disabled:opacity-40">
                            <Pencil size={14} className="mr-1 inline" /> Edit
                          </button>
                          <button disabled={busy === user.id} onClick={() => void toggleBlock(user)}
                            className="rounded-lg border border-amber-400/20 px-3 py-2 text-xs text-amber-300 hover:bg-amber-500/10 disabled:opacity-40">
                            {user.is_blocked ? <CheckCircle size={14} className="mr-1 inline" /> : <Ban size={14} className="mr-1 inline" />}
                            {user.is_blocked ? "Unblock" : "Block"}
                          </button>
                          <button disabled={busy === user.id} onClick={() => void deleteUser(user)}
                            className="rounded-lg border border-red-400/20 px-3 py-2 text-xs text-red-300 hover:bg-red-500/10 disabled:opacity-40">
                            <Trash2 size={14} className="mr-1 inline" /> Delete
                          </button>
                        </>}
                      </div>
                    </div>
                    <div className="grid gap-2 text-xs text-slate-400 sm:grid-cols-2">
                      <p className="flex items-center gap-2"><Calendar size={14} /> Joined: {date(user.created_at)}</p>
                      <p className="flex items-center gap-2"><Clock size={14} /> Last login: {date(user.last_sign_in_at)}</p>
                    </div>
                    {busy === user.id && <p className="text-xs text-indigo-300">Updating account...</p>}
                  </article>
                );
              })}
            </div>
          )}
        </section>
        <p className="text-center text-xs text-slate-500">Protected administration • Changes are verified by Supabase database functions.</p>
      </div>
    </main>
  );
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="metric-card">
      <div className="metric-icon">{icon}</div>
      <p className="mt-4 text-sm text-slate-400">{label}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums text-white">{value}</p>
    </div>
  );
}
