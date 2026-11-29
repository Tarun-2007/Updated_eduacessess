"use client";

import { useEffect, useState } from "react";
import { fetchMe, updateProfile, type User } from "@/lib/client-api";

export default function ProfileForm() {
  const [user, setUser] = useState<User | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchMe().then((u) => {
      setUser(u);
      if (u) {
        setFirstName(u.firstName);
        setLastName(u.lastName);
      }
    });
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null); setMsg(null); setLoading(true);
    try {
      await updateProfile(firstName, lastName);
      setMsg("Profile updated successfully.");
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  if (!user) return <p>Loading...</p>;

  return (
    <form onSubmit={onSubmit} className="card max-w-xl space-y-4">
      <div>
        <label className="label">Email (cannot change)</label>
        <input disabled className="input bg-slate-50" value={user.email} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">First name</label>
          <input required className="input" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
        </div>
        <div>
          <label className="label">Last name</label>
          <input required className="input" value={lastName} onChange={(e) => setLastName(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="label">Role</label>
        <input disabled className="input bg-slate-50" value={user.role} />
      </div>
      {msg && <div className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{msg}</div>}
      {err && <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
      <button type="submit" disabled={loading} className="btn-primary">
        {loading ? "Saving..." : "Save changes"}
      </button>
    </form>
  );
}
