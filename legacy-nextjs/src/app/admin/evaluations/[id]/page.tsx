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
interface EvalData {
  evaluation: {
    id: number; totalMarks: number; maxMarks: number; percentage: number;
    isPassed: boolean; correctCount: number; wrongCount: number; unansweredCount: number;
    evaluatedAt: string; auditLog: any[];
  };
  attempt: { id: number; startTime: string; endTime: string | null; status: string; submissionType: string | null; deadline: string };
  exam: { id: number; title: string; passMarks: number; maxMarks: number; resultPublished: boolean };
  student: { id: number; email: string; firstName: string; lastName: string };
  details: Detail[];
}

export default function EvaluationDetailPage() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id);
  const [data, setData] = useState<EvalData | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [manualMarks, setManualMarks] = useState<string>("");
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const load = () => {
    fetch(`/api/admin/evaluations/${id}`, { credentials: "include" })
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (!ok) { setErr(j.error); return; }
        setData(j);
        setManualMarks(String(j.evaluation.totalMarks));
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [id]);

  async function doAction(action: "reevaluate" | "updateMarks") {
    setActionMsg(null);
    const body: any = { action };
    if (action === "updateMarks") {
      const n = Number(manualMarks);
      if (isNaN(n) || n < 0 || n > (data?.evaluation.maxMarks ?? 0)) {
        setActionMsg("Please enter a valid total between 0 and max marks.");
        return;
      }
      body.totalMarks = n;
      body.reason = "Manual adjustment by administrator";
    }
    const res = await fetch(`/api/admin/evaluations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });
    const d = await res.json();
    if (!res.ok) { setActionMsg(d.error || "Action failed"); return; }
    setActionMsg(action === "reevaluate" ? "Re-evaluated successfully." : "Marks updated.");
    load();
  }

  if (loading) return <div className="mx-auto max-w-6xl px-6 py-8">Loading...</div>;
  if (err) return <div className="mx-auto max-w-6xl px-6 py-8 text-red-600">{err}</div>;
  if (!data) return null;

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
      <div>
        <Link href="/admin/evaluations" className="text-sm text-indigo-600 hover:underline">← Back to evaluations</Link>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">{data.exam.title}</h1>
        <p className="text-sm text-slate-600">
          Student: {data.student.firstName} {data.student.lastName} ({data.student.email})
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-4">
          <div className="text-xs text-slate-500">Total</div>
          <div className="mt-1 text-2xl font-bold">{data.evaluation.totalMarks} / {data.evaluation.maxMarks}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500">Percentage</div>
          <div className="mt-1 text-2xl font-bold">{data.evaluation.percentage}%</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500">Result</div>
          <div className="mt-1">
            {data.evaluation.isPassed ? (
              <span className="badge bg-emerald-100 text-emerald-800">PASS</span>
            ) : (
              <span className="badge bg-rose-100 text-rose-800">FAIL</span>
            )}
            <StatusBadge status={data.attempt.status} />
          </div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500">Submission</div>
          <div className="mt-1 text-sm"><StatusBadge status={data.attempt.submissionType} /></div>
          <div className="text-xs text-slate-500 mt-1">
            {data.attempt.startTime ? `Started: ${formatDateTime(data.attempt.startTime)}` : ""}
          </div>
        </div>
      </div>

      <div className="card space-y-3">
        <h2 className="text-lg font-semibold">Administrator actions</h2>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="label">Manual total marks</label>
            <input type="number" step="0.25" min={0} max={data.evaluation.maxMarks} className="input w-40" value={manualMarks} onChange={(e) => setManualMarks(e.target.value)} />
          </div>
          <button onClick={() => doAction("updateMarks")} className="btn-primary">Update marks</button>
          <button onClick={() => doAction("reevaluate")} className="btn-secondary">Re-evaluate (auto-grade)</button>
        </div>
        {actionMsg && <div className="rounded bg-slate-50 px-3 py-2 text-sm text-slate-700">{actionMsg}</div>}
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Question-wise breakdown</h2>
        {data.details.map((d, idx) => (
          <div key={d.questionId} className="card">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs text-slate-500">Q{idx + 1} ({d.marks} marks)</div>
                <p className="mt-1 font-medium whitespace-pre-wrap">{d.questionText}</p>
              </div>
              <span className={`badge ${d.isCorrect ? "bg-emerald-100 text-emerald-800" : d.selectedOptionLabel ? "bg-rose-100 text-rose-800" : "bg-slate-100 text-slate-700"}`}>
                {d.marksAwarded} / {d.marks}
              </span>
            </div>
            <div className="mt-2 space-y-1 text-sm">
              <div>Student's answer: {d.selectedOptionLabel ? `${d.selectedOptionLabel}. ${d.selectedOptionText}` : <em className="text-slate-500">Unanswered</em>}</div>
              <div>Correct answer: {d.correctOptionLabel}. {d.correctOptionText}</div>
            </div>
          </div>
        ))}
      </div>

      {data.evaluation.auditLog && data.evaluation.auditLog.length > 0 && (
        <div className="card">
          <h2 className="text-lg font-semibold">Audit log</h2>
          <ul className="mt-2 space-y-1 text-xs text-slate-600">
            {data.evaluation.auditLog.map((a: any, i: number) => (
              <li key={i}>{new Date(a.at).toLocaleString()} — {a.action} by {a.operatorId || "system"} {a.previousMarks !== undefined ? `(${a.previousMarks} → ${a.newMarks})` : ""}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
