"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { formatDateTime } from "@/lib/exam-status";
import StatusBadge from "@/components/StatusBadge";

interface Detail {
  questionId: number;
  questionText: string;
  marks: number;
  marksAwarded: number;
  isCorrect: boolean;
  selectedOptionLabel: string | null;
  selectedOptionText: string | null;
  correctOptionLabel: string | null;
  correctOptionText: string | null;
}
interface ResultData {
  exam: { id: number; title: string; maxMarks: number; passMarks: number };
  attempt: { id: number; startTime: string; endTime: string | null; submissionType: string | null };
  evaluation: {
    totalMarks: number;
    maxMarks: number;
    percentage: number;
    isPassed: boolean;
    correctCount: number;
    wrongCount: number;
    unansweredCount: number;
  };
  details: Detail[];
}

export default function ResultPage() {
  const params = useParams<{ aid: string }>();
  const aid = parseInt(params.aid);
  const [data, setData] = useState<ResultData | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/student/results/${aid}`, { credentials: "include" })
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (!ok) { setErr(j.error); return; }
        setData(j);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, [aid]);

  if (loading) return <div className="mx-auto max-w-5xl px-6 py-10">Loading...</div>;
  if (err) return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <div className="card">
        <h1 className="text-xl font-semibold text-red-700">Could not load result</h1>
        <p className="mt-2 text-slate-700">{err}</p>
        <Link href="/student/history" className="btn-secondary mt-4">Back to history</Link>
      </div>
    </div>
  );
  if (!data) return null;

  return (
    <div className="mx-auto max-w-5xl px-6 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Result: {data.exam.title}</h1>
        <StatusBadge status={data.evaluation.isPassed ? "PASS" : "FAIL"} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-4">
          <div className="text-xs text-slate-500">Total Marks</div>
          <div className="mt-1 text-2xl font-bold">{data.evaluation.totalMarks} / {data.evaluation.maxMarks}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500">Percentage</div>
          <div className="mt-1 text-2xl font-bold">{data.evaluation.percentage}%</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500">Correct / Wrong / Unanswered</div>
          <div className="mt-1 text-lg font-semibold">
            <span className="text-emerald-600">{data.evaluation.correctCount}</span>
            {" / "}
            <span className="text-rose-600">{data.evaluation.wrongCount}</span>
            {" / "}
            <span className="text-slate-500">{data.evaluation.unansweredCount}</span>
          </div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500">Pass Percentage</div>
          <div className="mt-1 text-2xl font-bold">{data.exam.passMarks}%</div>
        </div>
      </div>

      <div className="card">
        <h2 className="text-lg font-semibold">Submission details</h2>
        <div className="mt-2 grid gap-1 text-sm text-slate-700">
          <div>Started: {formatDateTime(data.attempt.startTime)}</div>
          <div>Ended: {data.attempt.endTime ? formatDateTime(data.attempt.endTime) : "—"}</div>
          <div>Submission type: {data.attempt.submissionType?.replace(/_/g, " ")}</div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Question-wise feedback</h2>
        {data.details.map((d, idx) => (
          <div key={d.questionId} className="card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500">Question {idx + 1}</div>
                <p className="mt-1 font-medium text-slate-900 whitespace-pre-wrap">{d.questionText}</p>
              </div>
              <span className={`badge ${d.isCorrect ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>
                {d.marksAwarded} / {d.marks}
              </span>
            </div>
            <div className="mt-3 space-y-2 text-sm">
              <div>
                <span className="font-medium text-slate-700">Your answer: </span>
                {d.selectedOptionLabel ? (
                  <span>{d.selectedOptionLabel}. {d.selectedOptionText}</span>
                ) : <span className="text-slate-500">Unanswered</span>}
              </div>
              <div>
                <span className="font-medium text-slate-700">Correct answer: </span>
                <span>{d.correctOptionLabel}. {d.correctOptionText}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <Link href="/student/history" className="btn-secondary">Back to history</Link>
        <Link href="/student/dashboard" className="btn-primary">Go to dashboard</Link>
      </div>
    </div>
  );
}
