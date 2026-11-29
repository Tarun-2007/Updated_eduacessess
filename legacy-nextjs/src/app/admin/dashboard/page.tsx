"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface DashStats {
  totalStudents: number;
  totalAdmins: number;
  totalExams: number;
  activeExams: number;
  upcomingExams: number;
  completedExams: number;
  totalSubmissions: number;
  pendingSubmissions: number;
  evaluatedSubmissions: number;
  resultsPublished: number;
  passedCount: number;
  failedCount: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashStats | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/dashboard", { credentials: "include" })
      .then((r) => r.json())
      .then(setStats)
      .catch((e) => setErr(e.message));
  }, []);

  if (err) return <div className="mx-auto max-w-5xl px-6 py-10 text-red-600">{err}</div>;
  if (!stats) return <div className="mx-auto max-w-5xl px-6 py-10">Loading dashboard...</div>;

  const totalEvals = stats.passedCount + stats.failedCount;
  const passRate = totalEvals > 0 ? ((stats.passedCount / totalEvals) * 100).toFixed(1) : "0";

  const cards = [
    { label: "Total Students", value: stats.totalStudents, link: "/admin/users?role=STUDENT", accent: "bg-sky-50 text-sky-700" },
    { label: "Total Administrators", value: stats.totalAdmins, link: "/admin/users?role=ADMIN", accent: "bg-indigo-50 text-indigo-700" },
    { label: "Total Exams", value: stats.totalExams, link: "/admin/exams", accent: "bg-slate-100 text-slate-700" },
    { label: "Active Exams (Live)", value: stats.activeExams, link: "/admin/exams", accent: "bg-emerald-50 text-emerald-700" },
    { label: "Upcoming Exams", value: stats.upcomingExams, link: "/admin/exams", accent: "bg-sky-50 text-sky-700" },
    { label: "Completed Exams", value: stats.completedExams, link: "/admin/exams", accent: "bg-slate-100 text-slate-700" },
    { label: "Total Submissions", value: stats.totalSubmissions, link: "/admin/submissions", accent: "bg-indigo-50 text-indigo-700" },
    { label: "Pending (In progress)", value: stats.pendingSubmissions, link: "/admin/submissions?status=IN_PROGRESS", accent: "bg-amber-50 text-amber-700" },
    { label: "Evaluated", value: stats.evaluatedSubmissions, link: "/admin/evaluations", accent: "bg-violet-50 text-violet-700" },
    { label: "Results Published", value: stats.resultsPublished, link: "/admin/evaluations", accent: "bg-emerald-50 text-emerald-700" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
        <p className="mt-1 text-slate-600">Overview of platform activity.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {cards.map((c) => (
          <Link key={c.label} href={c.link} className="card p-4 hover:shadow-md transition-shadow">
            <div className={`badge ${c.accent} self-start`}>{c.label}</div>
            <div className="mt-3 text-2xl font-bold text-slate-900">{c.value}</div>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="text-lg font-semibold">Pass / Fail</h2>
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-md bg-emerald-50 p-4">
              <div className="text-2xl font-bold text-emerald-700">{stats.passedCount}</div>
              <div className="text-xs text-emerald-700">Passed</div>
            </div>
            <div className="rounded-md bg-rose-50 p-4">
              <div className="text-2xl font-bold text-rose-700">{stats.failedCount}</div>
              <div className="text-xs text-rose-700">Failed</div>
            </div>
            <div className="rounded-md bg-slate-100 p-4">
              <div className="text-2xl font-bold text-slate-900">{passRate}%</div>
              <div className="text-xs text-slate-600">Pass rate</div>
            </div>
          </div>
        </div>
        <div className="card">
          <h2 className="text-lg font-semibold">Quick actions</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link href="/admin/users" className="btn-secondary justify-start">👥 Manage users</Link>
            <Link href="/admin/exams" className="btn-secondary justify-start">📝 Manage exams</Link>
            <Link href="/admin/submissions" className="btn-secondary justify-start">📨 Submissions</Link>
            <Link href="/admin/evaluations" className="btn-secondary justify-start">✅ Evaluations</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
