"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import { formatDateTime } from "@/lib/exam-status";

interface UserRow {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: "ADMIN" | "STUDENT";
  status: "ACTIVE" | "BLOCKED" | "DEACTIVATED";
  createdAt: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (role) params.set("role", role);
    if (status) params.set("status", status);
    fetch(`/api/admin/users?${params.toString()}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setUsers(d.users || []))
      .finally(() => setLoading(false));
  }, [search, role, status]);

  useEffect(() => { load(); }, [load]);

  async function updateStatus(id: number, newStatus: string) {
    if (!confirm(`Change this user's status to ${newStatus}?`)) return;
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status: newStatus }),
    });
    const d = await res.json();
    if (!res.ok) { alert(d.error || "Error"); return; }
    load();
  }

  async function updateRole(id: number, newRole: string) {
    if (!confirm(`Change this user's role to ${newRole}?`)) return;
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ role: newRole }),
    });
    const d = await res.json();
    if (!res.ok) { alert(d.error || "Error"); return; }
    load();
  }

  async function deleteUser(id: number) {
    if (!confirm("Are you sure you want to DELETE this user? This cannot be undone.")) return;
    const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE", credentials: "include" });
    const d = await res.json();
    if (!res.ok) { alert(d.error || "Error"); return; }
    load();
  }

  async function resetPassword(id: number) {
    const pw = prompt("Enter new password (min 6 characters):");
    if (!pw) return;
    const res = await fetch(`/api/admin/users/${id}/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ newPassword: pw }),
    });
    const d = await res.json();
    if (!res.ok) { alert(d.error || "Error"); return; }
    alert("Password reset successfully.");
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
        <button onClick={() => setShowCreate(true)} className="btn-primary">+ Create user</button>
      </div>

      <div className="card">
        <div className="grid gap-3 md:grid-cols-4">
          <input className="input" placeholder="Search email or name..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="input" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">All roles</option>
            <option value="ADMIN">Admin</option>
            <option value="STUDENT">Student</option>
          </select>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="BLOCKED">Blocked</option>
            <option value="DEACTIVATED">Deactivated</option>
          </select>
          <button onClick={load} className="btn-secondary">Apply filters</button>
        </div>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : users.length === 0 ? (
        <div className="card text-center py-12 text-slate-500">No users found.</div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="font-medium text-slate-900">{u.firstName} {u.lastName}</td>
                  <td className="text-xs">{u.email}</td>
                  <td>
                    <select
                      value={u.role}
                      onChange={(e) => updateRole(u.id, e.target.value)}
                      className="rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                    >
                      <option value="STUDENT">STUDENT</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </td>
                  <td><StatusBadge status={u.status} /></td>
                  <td className="text-xs">{formatDateTime(u.createdAt)}</td>
                  <td>
                    <div className="flex gap-1 flex-wrap">
                      {u.status !== "ACTIVE" ? (
                        <button onClick={() => updateStatus(u.id, "ACTIVE")} className="rounded bg-emerald-600 px-2 py-1 text-xs text-white hover:bg-emerald-700">Activate</button>
                      ) : (
                        <button onClick={() => updateStatus(u.id, "BLOCKED")} className="rounded bg-amber-600 px-2 py-1 text-xs text-white hover:bg-amber-700">Block</button>
                      )}
                      <button onClick={() => resetPassword(u.id)} className="rounded bg-slate-600 px-2 py-1 text-xs text-white hover:bg-slate-700">Reset PW</button>
                      <button onClick={() => deleteUser(u.id)} className="rounded bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-700">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && <CreateUserModal onClose={() => setShowCreate(false)} onCreated={() => { setShowCreate(false); load(); }} />}
    </div>
  );
}

function CreateUserModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ email: "", firstName: "", lastName: "", password: "", role: "STUDENT" });
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null); setLoading(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ...form, status: "ACTIVE" }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      onCreated();
    } catch (e: any) {
      setErr(e.message);
    } finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <form onSubmit={onSubmit} className="card w-full max-w-md space-y-3">
        <h2 className="text-lg font-semibold">Create new user</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">First name</label>
            <input required className="input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          </div>
          <div>
            <label className="label">Last name</label>
            <input required className="input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="label">Email</label>
          <input required type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div>
          <label className="label">Temporary password</label>
          <input required minLength={6} className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <div>
          <label className="label">Role</label>
          <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="STUDENT">Student</option>
            <option value="ADMIN">Administrator</option>
          </select>
        </div>
        {err && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary">{loading ? "Creating..." : "Create user"}</button>
        </div>
      </form>
    </div>
  );
}
