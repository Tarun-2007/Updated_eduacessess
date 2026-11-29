"use client";

import { useState } from "react";
import { changePassword, logout } from "@/lib/client-api";
import { useRouter } from "next/navigation";

export default function ChangePasswordForm() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null); setMsg(null);
    if (newPassword.length < 6) return setErr("New password must be at least 6 characters.");
    if (newPassword !== confirmPassword) return setErr("Passwords don't match.");
    setLoading(true);
    try {
      await changePassword(currentPassword, newPassword);
      setMsg("Password updated successfully. Please log in again.");
      setTimeout(async () => {
        await logout();
        router.push("/login");
        router.refresh();
      }, 1500);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card max-w-md space-y-4">
      <div>
        <label className="label">Current password</label>
        <input required type="password" className="input" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
      </div>
      <div>
        <label className="label">New password</label>
        <input required type="password" className="input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
      </div>
      <div>
        <label className="label">Confirm new password</label>
        <input required type="password" className="input" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
      </div>
      {msg && <div className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{msg}</div>}
      {err && <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? "Updating..." : "Change password"}
      </button>
    </form>
  );
}
