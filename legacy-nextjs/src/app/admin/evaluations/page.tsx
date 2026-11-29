"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import { formatDateTime } from "@/lib/exam-status";

interface EvalRow {
  id: number;
  attemptId: number;
  examId: number;
  examTitle: string;
  studentEmail: string;
  studentFirstName: string;
  studentLastName: string;
  totalMarks: number;
  maxMarks: number;
  percentage: number;
  isPassed: boolean;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  evaluatedAt: string;
  resultPublished: boolean;
}

export default function EvaluationsPage() {
  const [rows, setRows] = useState<EvalRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/evaluations", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setRows(d.evaluations || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Evaluations & Results</h1>
      {loading ? (
        <p>Loading...</p>
      ) : rows.length === 0 ? (
        <div className="card text-center py-12 text-slate-500">
          No evaluations yet. Submissions will appear here after they are auto-graded.
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Exam</th>
                <th>Student</th>
                <th>Marks</th>
                <th>%</th>
                <th>Correct/Wrong/NA</th>
                <th>Pass?</th>
                <th>Published</th>
                <th>Evaluated</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="font-mono text-xs">{r.id}</td>
                  <td className="font-medium">{r.examTitle}</td>
                  <td className="text-xs">{r.studentFirstName} {r.studentLastName} &lt;{r.studentEmail}&gt;</td>
                  <td>{r.totalMarks} / {r.maxMarks}</td>
                  <td>{r.percentage.toFixed(1)}%</td>
                  <td className="text-xs">
                    <span className="text-emerald-700">{r.correctCount}</span> /{" "}
                    <span className="text-rose-700">{r.wrongCount}</span> /{" "}
                    <span className="text-slate-500">{r.unansweredCount}</span>
                  </td>
                  <td>
                    {r.isPassed ? (
                      <span className="badge bg-emerald-100 text-emerald-800">PASS</span>
                    ) : (
                      <span className="badge bg-rose-100 text-rose-800">FAIL</span>
                    )}
                  </td>
                  <td>
                    <StatusBadge status={r.resultPublished ? "RESULT_PUBLISHED" : "EVALUATED"} />
                  </td>
                  <td className="text-xs">{formatDateTime(r.evaluatedAt)}</td>
                  <td>
                    <Link href={`/admin/evaluations/${r.id}`} className="text-indigo-600 text-sm hover:underline">
                      View / Edit
                    </Link>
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
