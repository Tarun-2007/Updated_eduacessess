"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import { formatDateTime } from "@/lib/exam-status";

interface Stats {
  totalExams: number;
  completedExams: number;
  upcomingExams: number;
  availableExams: number;
  pendingExams: number;
  resultsAvailable: number;
  averagePercentage: number;
}

interface Exam {
  id: number;
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  maxMarks: number;
  examStatus: string;
  studentStatus: string;
  attemptId: number | null;
  resultPublished: boolean;
}

const statCards: { key: keyof Stats; label: string; accent: string; link?: string }[] = [
  { key: "totalExams", label: "Total Exams", accent: "bg-slate-100 text-slate-700" },
  { key: "availableExams", label: "Available Now", accent: "bg-emerald-50 text-emerald-700", link: "/student/exams" },
  { key: "upcomingExams", label: "Upcoming", accent: "bg-sky-50 text-sky-700", link: "/student/exams" },
  { key: "pendingExams", label: "In Progress", accent: "bg-amber-50 text-amber-700", link: "/student/exams" },
  { key: "completedExams", label: "Completed", accent: "bg-indigo-50 text-indigo-700", link: "/student/history" },
  { key: "resultsAvailable", label: "Results Published", accent: "bg-emerald-50 text-emerald-700", link: "/student/history" },
];

export default function StudentDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [exams, setExams] = useState<Exam[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/student/dashboard", { credentials: "include" }).then((r) => r.json()),
      fetch("/api/student/exams", { credentials: "include" }).then((r) => r.json()),
    ])
      .then(([s, e]) => {
        setStats(s);
        setExams(e.exams || []);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="mx-auto max-w-7xl px-6 py-12"><p>Loading dashboard...</p></div>;
  }
  if (err) return <div className="mx-auto max-w-7xl px-6 py-12 text-red-600">{err}</div>;

  const now = new Date();
  const upcoming = exams.filter((e) => e.studentStatus === "UPCOMING").slice(0, 5);
  const available = exams.filter((e) => e.studentStatus === "AVAILABLE").slice(0, 5);
  const inProgress = exams.filter((e) => e.studentStatus === "IN_PROGRESS");
  const completed = exams.filter((e) => ["SUBMITTED", "AUTO_SUBMITTED", "EVALUATED", "RESULT_PUBLISHED"].includes(e.studentStatus)).slice(0, 5);

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Welcome back!</h1>
        <p className="text-slate-600 mt-1">Here's your examination overview.</p>
      </div>

      {stats && (
        <div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {statCards.map((c) => (
              <Link key={c.key} href={c.link || "#"} className="card p-4 hover:shadow-md transition-shadow">
                <div className={`badge ${c.accent} self-start`}>{c.label}</div>
                <div className="mt-3 text-2xl font-bold text-slate-900">{stats[c.key] ?? 0}</div>
              </Link>
            ))}
            <div className="card p-4">
              <div className="badge bg-violet-50 text-violet-700 self-start">Average %</div>
              <div className="mt-3 text-2xl font-bold text-slate-900">{stats.averagePercentage?.toFixed(1)}%</div>
            </div>
          </div>
        </div>
      )}

      {inProgress.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Continue your exam</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {inProgress.map((e) => (
              <div key={e.id} className="card p-5 border-l-4 border-amber-400">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900">{e.title}</h3>
                    <p className="text-sm text-slate-500 mt-1">You have an exam in progress.</p>
                  </div>
                  <StatusBadge status={e.studentStatus} />
                </div>
                <Link href={`/student/exam/${e.id}`} className="btn-primary mt-3 inline-flex">Resume Exam</Link>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Available to start</h2>
            <Link href="/student/exams" className="text-sm text-indigo-600 hover:underline">View all</Link>
          </div>
          {available.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No exams are currently available.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {available.map((e) => (
                <li key={e.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium text-slate-900">{e.title}</p>
                    <p className="text-xs text-slate-500">Ends: {formatDateTime(e.endTime)} • {e.durationMinutes} min</p>
                  </div>
                  <Link href={`/student/exam/${e.id}`} className="btn-primary">Start</Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Upcoming exams</h2>
            <Link href="/student/exams" className="text-sm text-indigo-600 hover:underline">View all</Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No upcoming exams scheduled.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {upcoming.map((e) => (
                <li key={e.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium text-slate-900">{e.title}</p>
                    <p className="text-xs text-slate-500">Starts: {formatDateTime(e.startTime)} • {e.durationMinutes} min</p>
                  </div>
                  <StatusBadge status="UPCOMING" />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Recent history</h2>
          <Link href="/student/history" className="text-sm text-indigo-600 hover:underline">View all</Link>
        </div>
        {completed.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">You haven't completed any exams yet.</p>
        ) : (
          <div className="table-wrap mt-3 ring-0">
            <table className="table">
              <thead>
                <tr>
                  <th>Exam</th>
                  <th>Status</th>
                  <th>End time</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {completed.map((e) => (
                  <tr key={e.id}>
                    <td className="font-medium text-slate-900">{e.title}</td>
                    <td><StatusBadge status={e.studentStatus} /></td>
                    <td className="text-xs">{e.endTime ? formatDateTime(e.endTime) : "—"}</td>
                    <td className="text-right">
                      {e.studentStatus === "RESULT_PUBLISHED" ? (
                        <Link href={`/student/result/${e.attemptId}`} className="text-indigo-600 text-sm hover:underline">View result</Link>
                      ) : (
                        <span className="text-xs text-slate-400">Results pending</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
