"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import { formatDateTime } from "@/lib/exam-status";

interface Exam {
  id: number;
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  maxMarks: number;
  totalQuestions: number;
  examStatus: string;
  studentStatus: string;
  attemptId: number | null;
}

export default function StudentExamsPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("ALL");

  useEffect(() => {
    fetch("/api/student/exams", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setExams(d.exams || []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = exams.filter((e) => {
    if (filter === "ALL") return true;
    return e.studentStatus === filter;
  });

  const tabs = ["ALL", "AVAILABLE", "UPCOMING", "IN_PROGRESS", "SUBMITTED", "AUTO_SUBMITTED", "EVALUATED", "RESULT_PUBLISHED", "EXPIRED"];

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">My Exams</h1>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium border transition-colors ${
              filter === t ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
            }`}
          >
            {t.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-slate-500">No exams found for this filter.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((e) => {
            const canStart = e.studentStatus === "AVAILABLE";
            const inProgress = e.studentStatus === "IN_PROGRESS";
            const viewResult = e.studentStatus === "RESULT_PUBLISHED";
            return (
              <div key={e.id} className="card">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold text-slate-900">{e.title}</h3>
                  <StatusBadge status={e.studentStatus} />
                </div>
                {e.description && <p className="mt-1 text-sm text-slate-600 line-clamp-2">{e.description}</p>}
                <dl className="mt-3 space-y-1 text-xs text-slate-600">
                  <div className="flex justify-between"><dt>Start</dt><dd>{formatDateTime(e.startTime)}</dd></div>
                  <div className="flex justify-between"><dt>End</dt><dd>{formatDateTime(e.endTime)}</dd></div>
                  <div className="flex justify-between"><dt>Duration</dt><dd>{e.durationMinutes} minutes</dd></div>
                  <div className="flex justify-between"><dt>Questions</dt><dd>{e.totalQuestions}</dd></div>
                  <div className="flex justify-between"><dt>Max marks</dt><dd>{e.maxMarks}</dd></div>
                </dl>
                <div className="mt-4">
                  {canStart && <Link href={`/student/exam/${e.id}`} className="btn-primary w-full">Start Exam</Link>}
                  {inProgress && <Link href={`/student/exam/${e.id}`} className="btn-primary w-full">Resume Exam</Link>}
                  {viewResult && <Link href={`/student/result/${e.attemptId}`} className="btn-secondary w-full">View Result</Link>}
                  {!canStart && !inProgress && !viewResult && (
                    <button disabled className="btn-secondary w-full">
                      {e.studentStatus === "UPCOMING" ? "Not yet available" :
                       e.studentStatus === "EXPIRED" ? "Exam ended" :
                       e.studentStatus === "SUBMITTED" || e.studentStatus === "AUTO_SUBMITTED" ? "Submitted" :
                       e.studentStatus === "EVALUATED" ? "Awaiting results" : "Unavailable"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
