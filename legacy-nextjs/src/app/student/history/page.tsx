"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import { formatDateTime } from "@/lib/exam-status";

interface Row {
  attemptId: number;
  examId: number;
  examTitle: string;
  startTime: string;
  endTime: string | null;
  status: string;
  submissionType: string | null;
  totalMarks: number | null;
  percentage: number | null;
  isPassed: boolean | null;
  resultPublished: boolean;
}

export default function HistoryPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/student/history", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setRows(d.history || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Examination History & Results</h1>
      {loading ? (
        <p>Loading...</p>
      ) : rows.length === 0 ? (
        <div className="card text-center py-12 text-slate-500">
          You haven't taken any exams yet.
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Exam</th>
                <th>Start</th>
                <th>Submission</th>
                <th>Status</th>
                <th>Marks</th>
                <th>Result</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.attemptId}>
                  <td className="font-medium text-slate-900">{r.examTitle}</td>
                  <td className="text-xs">{formatDateTime(r.startTime)}</td>
                  <td className="text-xs"><StatusBadge status={r.submissionType} /></td>
                  <td><StatusBadge status={r.status} /></td>
                  <td>
                    {r.totalMarks !== null && r.totalMarks !== undefined ? (
                      <span>{r.totalMarks} ({r.percentage?.toFixed(1)}%)</span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td>
                    {r.isPassed === null ? (
                      <span className="text-slate-400">—</span>
                    ) : r.isPassed ? (
                      <span className="badge bg-emerald-100 text-emerald-800">PASS</span>
                    ) : (
                      <span className="badge bg-rose-100 text-rose-800">FAIL</span>
                    )}
                  </td>
                  <td className="text-right">
                    {r.status === "RESULT_PUBLISHED" ? (
                      <Link href={`/student/result/${r.attemptId}`} className="text-indigo-600 text-sm hover:underline">
                        View details
                      </Link>
                    ) : (
                      <span className="text-xs text-slate-400">Pending</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
