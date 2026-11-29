"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { fetchMe, register } from "@/lib/client-api";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    role: "STUDENT" as "STUDENT" | "ADMIN",
  });
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [canCreateAdmin, setCanCreateAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    fetchMe().then((user) => {
      if (!active) return;
      const isAdmin = user?.role === "ADMIN";
      setCanCreateAdmin(isAdmin);
      if (!isAdmin) {
        setForm((current) => ({ ...current, role: "STUDENT" }));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const user = await register(
        form.email,
        form.password,
        form.firstName,
        form.lastName,
        form.role,
      );
      router.push(user.role === "ADMIN" ? "/admin/users" : "/student/dashboard");
      router.refresh();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-120px)] max-w-md flex-col justify-center px-4 py-12">
      <div className="card">
        <h1 className="text-2xl font-bold text-slate-900">Create an account</h1>
        <p className="mt-1 text-sm text-slate-500">Create a student or administrator account.</p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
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
            <label className="label">Password (min 6 characters)</label>
            <input required type="password" minLength={6} className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="role">Account role</label>
            <select
              id="role"
              className="input"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as "STUDENT" | "ADMIN" })}
            >
              <option value="STUDENT">Student</option>
              {canCreateAdmin && <option value="ADMIN">Administrator</option>}
            </select>
            {canCreateAdmin && form.role === "ADMIN" && (
              <p className="mt-1 text-xs text-slate-500">
                This account will be created with administrator access.
              </p>
            )}
            {!canCreateAdmin && (
              <div className="mt-2 rounded-md bg-indigo-50 p-3 text-sm text-indigo-900">
                <p>Administrator registration requires an authenticated administrator.</p>
                <Link
                  href="/login?role=ADMIN&returnTo=register"
                  className="mt-1 inline-block font-semibold text-indigo-700 hover:underline"
                >
                  Sign in as administrator
                </Link>
              </div>
            )}
          </div>
          {err && <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-600">
          Already have an account? <Link href="/login" className="font-medium text-indigo-600 hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
