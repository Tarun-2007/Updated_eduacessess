"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { login, type User } from "@/lib/client-api";

interface LoginFormProps {
  initialRole: User["role"];
  returnToRegistration: boolean;
}

export default function LoginForm({ initialRole, returnToRegistration }: LoginFormProps) {
  const router = useRouter();
  const [loginRole, setLoginRole] = useState(initialRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const u = await login(email, password, loginRole);
      router.push(
        u.role === "ADMIN"
          ? returnToRegistration ? "/register" : "/admin/dashboard"
          : "/student/dashboard",
      );
      router.refresh();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-background relative isolate flex min-h-[calc(100vh-120px)] items-center justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 px-4 py-10 sm:px-6 lg:py-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_18%_18%,rgba(129,140,248,0.26),transparent_38%),radial-gradient(ellipse_at_82%_78%,rgba(56,189,248,0.18),transparent_34%)]"
      />
      <div aria-hidden="true" className="pointer-events-none absolute -left-28 top-1/4 -z-10 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 bottom-0 -z-10 h-96 w-96 rounded-full bg-cyan-400/15 blur-3xl" />
      <svg
        aria-hidden="true"
        viewBox="0 0 640 560"
        fill="none"
        className="pointer-events-none absolute -left-24 top-1/2 hidden h-[min(72vh,620px)] w-[min(72vh,620px)] -translate-y-1/2 text-white/[0.12] md:block"
      >
        <circle cx="320" cy="280" r="248" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="320" cy="280" r="220" stroke="currentColor" strokeWidth="1" strokeDasharray="4 12" />
        <path d="m92 216 228-130 228 130-228 130L92 216Z" fill="currentColor" fillOpacity=".08" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
        <path d="M170 263v91c82 70 218 70 300 0v-91M548 217v108" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M548 323c-22 29-22 58 0 87 22-29 22-58 0-87Z" fill="currentColor" fillOpacity=".38" />
        <path d="M126 390c66-33 132-33 198 0 66-33 132-33 198 0v83c-66-33-132-33-198 0-66-33-132-33-198 0v-83Z" fill="currentColor" fillOpacity=".1" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
        <path d="M324 391v82m-157-50c47-13 92-10 135 9m45-9c43-19 88-22 135-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-16">
        <section className="hidden px-4 text-white lg:block">
          <p className="mb-5 text-sm font-semibold uppercase tracking-[0.28em] text-indigo-200">EduAssess Global</p>
          <h2 className="max-w-xl text-5xl font-bold leading-tight tracking-tight xl:text-6xl">
            Learn boldly.<br />
            <span className="text-indigo-200">Achieve more.</span>
          </h2>
          <p className="mt-6 max-w-lg text-lg leading-8 text-slate-300">
            A secure place to take exams, track your progress, and turn your hard work into achievement.
          </p>
          <div className="mt-9 flex flex-wrap gap-3 text-sm text-indigo-100">
            <span className="rounded-full border border-white/15 bg-white/5 px-4 py-2 backdrop-blur">Secure exams</span>
            <span className="rounded-full border border-white/15 bg-white/5 px-4 py-2 backdrop-blur">Instant results</span>
            <span className="rounded-full border border-white/15 bg-white/5 px-4 py-2 backdrop-blur">Progress tracking</span>
          </div>
        </section>

        <div className="w-full max-w-md justify-self-center rounded-3xl border border-white/50 bg-white/95 p-7 shadow-2xl shadow-slate-950/30 backdrop-blur-xl sm:p-9 lg:max-w-none">
          <div className="mb-7 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/25">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6">
                <path d="M4 8.5 12 4l8 4.5-8 4.5L4 8.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="M7 10.5v4c2.8 2.2 7.2 2.2 10 0v-4M20 9v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-bold tracking-wide text-slate-900">EduAssess Global</p>
              <p className="text-xs text-slate-500">Your learning, assessed securely</p>
            </div>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            {loginRole === "ADMIN" ? "Administrator sign in" : "Welcome back"}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {loginRole === "ADMIN"
              ? "Sign in with an administrator account."
              : "Sign in to access your student account and continue."}
          </p>
          <div className="mt-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Account type">
            {(["STUDENT", "ADMIN"] as const).map((role) => (
              <button
                key={role}
                type="button"
                role="tab"
                aria-selected={loginRole === role}
                onClick={() => setLoginRole(role)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  loginRole === role
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {role === "ADMIN" ? "Admin login" : "Student login"}
              </button>
            ))}
          </div>
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" type="password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {err && <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Signing in..." : "Sign in"}
          </button>
          </form>
          <p className="mt-4 text-center text-sm text-slate-600">
            Don&apos;t have an account?
            <br className="sm:hidden" />{" "}
            <Link href="/register" className="font-medium text-indigo-600 hover:underline">Register as student</Link>
          </p>
          <div className="mt-6 rounded-md bg-slate-50 p-3 text-xs text-slate-600">
            <p className="font-semibold text-slate-700">Demo accounts</p>
            <p>Admin: admin@eduassess.com / admin123</p>
            <p>Student: student@eduassess.com / student123</p>
          </div>
        </div>
      </div>
    </div>
  );
}
