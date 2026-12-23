"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Users, UserCheck, UserX, Search, RefreshCw, ShieldCheck,
  Pencil, Ban, CheckCircle, Trash2, Mail, Calendar, Clock, Radio
} from "lucide-react";

type AdminUser = {
  id: string;
  email: string | null;
  full_name: string | null;
  role: string;
  is_blocked: boolean;
  created_at: string;
  last_sign_in_at: string | null;
  last_seen_at: string | null;
};

const OWNER = "sardarmobeen681@gmail.com";
const ONLINE_WINDOW = 90000;

function date(value: string | null) {
  if (!value) return "Never";
  return new Date(value).toLocaleString();
}

function online(value: string | null) {
  if (!value) return false;
  const age = Date.now() - new Date(value).getTime();
  return age >= 0 && age < ONLINE_WINDOW;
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
    setError("");
    const { data: auth, error: authError } = await supabase.auth.getUser();

    if (authError || !auth.user) {
      setError("Please sign in again.");
      setLoading(false);
      return;
    }

    const { data: allowed, error: adminError } =
      await supabase.rpc("is_current_user_admin");

    if (adminError || allowed !== true) {
      setError("Admin access could not be verified.");
      setLoading(false);
      return;
    }

    const { data, error: listError } =
      await supabase.rpc("admin_list_users");

    if (listError) setError(listError.message);
    else setUsers((data ?? []) as AdminUser[]);

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    void loadUsers();
    const timer = window.setInterval(() => void loadUsers(), 20000);
    return () => window.clearInterval(timer);
  }, [loadUsers]);

  const filtered = users.filter(user =>
    [user.full_name, user.email].some(value =>
      (value ?? "").toLowerCase().includes(search.toLowerCase())
    )
  );

  async function perform(
    id: string,
    action: () => Promise<{ error: { message: string } | null }>,
    success: string
  ) {
    setBusy(id);
    setError("");
    setNotice("");

    try {
      const result = await action();
      if (result.error) setError(result.error.message);
      else {
        setNotice(success);
        await loadUsers();
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function editName(user: AdminUser) {
    if (user.email?.toLowerCase() === OWNER) return;

    const name = window.prompt(
      "Enter the user's new full name:",
      user.full_name ?? ""
    );
    if (name === null) return;

    await perform(user.id, async () => {
      const { error } = await supabase.rpc("admin_update_user_name", {
        p_user_id: user.id,
        p_full_name: name
      });
      return { error };
    }, "User name updated.");
  }

  async function changeRole(user: AdminUser, role: string) {
    if (user.email?.toLowerCase() === OWNER) return;
    if (!["user", "staff", "admin"].includes(role)) return;

    if (!window.confirm(
      `Change ${user.email}'s role to ${role.toUpperCase()}?`
    )) {
      await loadUsers();
      return;
    }

    await perform(user.id, async () => {
      const { error } = await supabase.rpc("admin_update_user_role", {
        p_user_id: user.id,
        p_role: role
      });
      return { error };
    }, `Role changed to ${role}.`);
  }

  async function toggleBlock(user: AdminUser) {
    if (user.email?.toLowerCase() === OWNER || user.role === "admin") return;

    const action = user.is_blocked ? "unblock" : "block";
    if (!window.confirm(`Are you sure you want to ${action} ${user.email}?`)) {
      return;
    }

    await perform(user.id, async () => {
      const { error } = await supabase.rpc("admin_set_user_blocked", {
        p_user_id: user.id,
        p_blocked: !user.is_blocked
      });
      return { error };
    }, `User ${action}ed successfully.`);
  }

  async function deleteUser(user: AdminUser) {
    if (user.email?.toLowerCase() === OWNER || user.role === "admin") return;

    if (!window.confirm(
      `Permanently delete ${user.email}? This cannot be undone.`
    )) return;

    await perform(user.id, async () => {
      const { error } = await supabase.rpc("admin_delete_user", {
        p_user_id: user.id
      });
      return { error };
    }, "User account deleted.");
  }

  const onlineCount = users.filter(
    user => !user.is_blocked && online(user.last_seen_at)
  ).length;
  const activeCount = users.filter(user => !user.is_blocked).length;
  const blockedCount = users.filter(user => user.is_blocked).length;
  const staffCount = users.filter(user => user.role === "staff").length;
  const adminCount = users.filter(user => user.role === "admin").length;

  return (
    <main className="weather-shell min-h-screen p-4 sm:p-7">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-indigo-300">
              <ShieldCheck size={17} />
              WEATHERWISE 360 / OWNER CONTROL CENTER
            </div>
            <h1 className="text-3xl font-bold text-white sm:text-4xl">
              Admin Dashboard
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Live users, staff roles and complete account management.
            </p>
          </div>
          <button
            onClick={() => {
              setLoading(true);
              void loadUsers();
            }}
            disabled={loading}
            className="primary-btn flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </header>

        {error && (
          <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
            {notice}
          </div>
        )}

        <section className="weather-grid">
          <Metric icon={<Users />} label="Total accounts" value={users.length} />
          <Metric icon={<Radio />} label="Online now" value={onlineCount} />
          <Metric icon={<UserCheck />} label="Unblocked accounts" value={activeCount} />
          <Metric icon={<UserX />} label="Blocked accounts" value={blockedCount} />
          <Metric icon={<ShieldCheck />} label="Staff members" value={staffCount} />
          <Metric icon={<ShieldCheck />} label="Administrators" value={adminCount} />
        </section>

        <section className="panel overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-white/10 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div>
              <h2 className="text-lg font-semibold text-white">
                User & Staff Management
              </h2>
              <p className="text-xs text-slate-400">
                {filtered.length} accounts • auto-refresh every 20 seconds
              </p>
            </div>
            <div className="relative w-full sm:max-w-sm">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder="Search name or email..."
                className="search-box w-full rounded-xl py-3 pl-10 pr-3 text-sm"
              />
            </div>
          </div>

          {loading ? (
            <div className="p-10 text-center text-slate-400">
              Loading accounts...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-slate-400">
              No users found.
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {filtered.map(user => {
                const owner = user.email?.toLowerCase() === OWNER;
                const isOnline = !user.is_blocked && online(user.last_seen_at);

                return (
                  <article key={user.id} className="flex flex-col gap-4 p-4 sm:p-5">
                    <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="break-all font-semibold text-white">
                            {user.full_name || "Unnamed user"}
                          </h3>

                          <span className={`rounded-full px-2.5 py-1 text-xs ${
                            user.role === "admin"
                              ? "bg-indigo-500/20 text-indigo-300"
                              : user.role === "staff"
                              ? "bg-cyan-500/20 text-cyan-300"
                              : "bg-slate-700/60 text-slate-300"
                          }`}>
                            {user.role}
                          </span>

                          <span className={`rounded-full px-2.5 py-1 text-xs ${
                            isOnline
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-slate-700/60 text-slate-400"
                          }`}>
                            {isOnline ? "● Online" : "○ Offline"}
                          </span>

                          {user.is_blocked && (
                            <span className="rounded-full bg-red-500/15 px-2.5 py-1 text-xs text-red-300">
                              Blocked
                            </span>
                          )}

                          {owner && (
                            <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs text-amber-300">
                              Owner
                            </span>
                          )}
                        </div>

                        <p className="mt-1 flex items-center gap-2 break-all text-sm text-slate-400">
                          <Mail size={14} />
                          {user.email || "No email"}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {!owner && (
                          <>
                            <select
                              aria-label={`Change role for ${user.email}`}
                              value={user.role}
                              disabled={busy === user.id}
                              onChange={event => void changeRole(user, event.target.value)}
                              className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
                            >
                              <option value="user">User</option>
                              <option value="staff">Staff</option>
                              <option value="admin">Admin</option>
                            </select>

                            <button
                              disabled={busy === user.id}
                              onClick={() => void editName(user)}
                              className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-200 hover:bg-white/10 disabled:opacity-40"
                            >
                              <Pencil size={14} className="mr-1 inline" /> Edit
                            </button>

                            {user.role !== "admin" && (
                              <>
                                <button
                                  disabled={busy === user.id}
                                  onClick={() => void toggleBlock(user)}
                                  className="rounded-lg border border-amber-400/20 px-3 py-2 text-xs text-amber-300 hover:bg-amber-500/10 disabled:opacity-40"
                                >
                                  {user.is_blocked
                                    ? <CheckCircle size={14} className="mr-1 inline" />
                                    : <Ban size={14} className="mr-1 inline" />}
                                  {user.is_blocked ? "Unblock" : "Block"}
                                </button>

                                <button
                                  disabled={busy === user.id}
                                  onClick={() => void deleteUser(user)}
                                  className="rounded-lg border border-red-400/20 px-3 py-2 text-xs text-red-300 hover:bg-red-500/10 disabled:opacity-40"
                                >
                                  <Trash2 size={14} className="mr-1 inline" /> Delete
                                </button>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-2 text-xs text-slate-400 sm:grid-cols-3">
                      <p className="flex items-center gap-2">
                        <Calendar size={14} /> Joined: {date(user.created_at)}
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock size={14} /> Last login: {date(user.last_sign_in_at)}
                      </p>
                      <p className="flex items-center gap-2">
                        <Radio size={14} /> Last activity: {date(user.last_seen_at)}
                      </p>
                    </div>

                    {busy === user.id && (
                      <p className="text-xs text-indigo-300">Updating account...</p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <p className="text-center text-xs text-slate-500">
          Owner-protected administration • Role changes restricted to the owner account.
        </p>
      </div>
    </main>
  );
}

function Metric({
  icon, label, value
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="metric-card">
      <div className="metric-icon">{icon}</div>
      <p className="mt-4 text-sm text-slate-400">{label}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums text-white">{value}</p>
    </div>
  );
}
