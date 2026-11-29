"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import { formatDateTime, computeExamStatus } from "@/lib/exam-status";

interface Exam {
  id: number;
  title: string;
  description: string | null;
  instructions: string | null;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  maxMarks: number;
  passMarks: number;
  totalQuestions: number;
  isActive: boolean;
  isCancelled: boolean;
  resultPublished: boolean;
  negativeMarking: boolean;
  negativeMarksPerWrong: number;
  totalAttempts: number;
  submittedAttempts: number;
}

function toLocalInput(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function AdminExamsPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<Exam | null>(null);
  const [search, setSearch] = useState("");

  const load = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    const res = await fetch(`/api/admin/exams?${params.toString()}`, { credentials: "include" });
    const d = await res.json();
    setExams(d.exams || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  async function toggleActive(e: Exam) {
    const res = await fetch(`/api/admin/exams/${e.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ isActive: !e.isActive }),
    });
    const d = await res.json();
    if (!res.ok) { alert(d.error); return; }
    load();
  }
  async function cancelExam(e: Exam) {
    if (!confirm(`Cancel exam "${e.title}"? Students will no longer be able to take it.`)) return;
    const res = await fetch(`/api/admin/exams/${e.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ isCancelled: true, isActive: false }),
    });
    const d = await res.json();
    if (!res.ok) { alert(d.error); return; }
    load();
  }
  async function deleteExam(ex: Exam) {
    if (!confirm(`Delete exam "${ex.title}"? This will also delete all questions, attempts and evaluations.`)) return;
    const res = await fetch(`/api/admin/exams/${ex.id}`, { method: "DELETE", credentials: "include" });
    if (!res.ok) { const d = await res.json(); alert(d.error); return; }
    load();
  }
  async function publishResults(e: Exam, publish: boolean) {
    if (!confirm(publish ? "Publish results for this exam?" : "Un-publish results for this exam?")) return;
    const res = await fetch(`/api/admin/exams/${e.id}/publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ publish }),
    });
    const d = await res.json();
    if (!res.ok) { alert(d.error); return; }
    load();
  }

  const filtered = exams.filter((e) => e.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Manage Exams</h1>
        <button onClick={() => setShowCreate(true)} className="btn-primary">+ Create exam</button>
      </div>

      <div className="card">
        <div className="flex gap-3">
          <input className="input max-w-sm" placeholder="Search by title..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <button onClick={load} className="btn-secondary">Search</button>
        </div>
      </div>

      {loading ? <p>Loading...</p> : filtered.length === 0 ? (
        <div className="card text-center py-12 text-slate-500">No exams yet. Create one to get started.</div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Schedule</th>
                <th>Duration</th>
                <th>Questions</th>
                <th>Max marks / pass %</th>
                <th>Attempts</th>
                <th>Status</th>
                <th>Results</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => {
                const s = computeExamStatus({ ...e, startTime: new Date(e.startTime), endTime: new Date(e.endTime) });
                return (
                  <tr key={e.id}>
                    <td className="font-medium text-slate-900">{e.title}</td>
                    <td className="text-xs">
                      <div>Start: {formatDateTime(e.startTime)}</div>
                      <div>End: {formatDateTime(e.endTime)}</div>
                    </td>
                    <td>{e.durationMinutes} min</td>
                    <td>{e.totalQuestions}</td>
                    <td>{e.maxMarks} / {e.passMarks}%</td>
                    <td>{e.submittedAttempts} / {e.totalAttempts}</td>
                    <td>
                      <div className="flex flex-col gap-1">
                        <StatusBadge status={e.isCancelled ? "CANCELLED" : s} />
                        {!e.isActive && !e.isCancelled && <StatusBadge status="DEACTIVATED" />}
                      </div>
                    </td>
                    <td>{e.resultPublished ? <StatusBadge status="RESULT_PUBLISHED" /> : <span className="text-xs text-slate-400">Not published</span>}</td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        <Link href={`/admin/exams/${e.id}/questions`} className="rounded bg-indigo-600 px-2 py-1 text-xs text-white hover:bg-indigo-700">Questions</Link>
                        <button onClick={() => setEditing(e)} className="rounded bg-slate-600 px-2 py-1 text-xs text-white hover:bg-slate-700">Edit</button>
                        <button onClick={() => toggleActive(e)} className="rounded bg-amber-600 px-2 py-1 text-xs text-white hover:bg-amber-700">{e.isActive ? "Deactivate" : "Activate"}</button>
                        {!e.isCancelled && <button onClick={() => cancelExam(e)} className="rounded bg-rose-600 px-2 py-1 text-xs text-white hover:bg-rose-700">Cancel</button>}
                        {e.resultPublished ? (
                          <button onClick={() => publishResults(e, false)} className="rounded bg-slate-500 px-2 py-1 text-xs text-white hover:bg-slate-600">Unpublish</button>
                        ) : (
                          <button onClick={() => publishResults(e, true)} className="rounded bg-emerald-600 px-2 py-1 text-xs text-white hover:bg-emerald-700">Publish</button>
                        )}
                        <button onClick={() => deleteExam(e)} className="rounded bg-red-700 px-2 py-1 text-xs text-white hover:bg-red-800">Delete</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && <ExamFormModal onClose={() => setShowCreate(false)} onSaved={load} />}
      {editing && <ExamFormModal exam={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </div>
  );
}

function ExamFormModal({ exam, onClose, onSaved }: { exam?: Exam | null; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    title: exam?.title || "",
    description: exam?.description || "",
    instructions: exam?.instructions || "",
    startTime: exam ? toLocalInput(exam.startTime) : toLocalInput(new Date()),
    endTime: exam ? toLocalInput(exam.endTime) : toLocalInput(new Date(Date.now() + 60 * 60 * 1000)),
    durationMinutes: exam?.durationMinutes || 60,
    passMarks: exam?.passMarks ?? 40,
    negativeMarking: exam?.negativeMarking || false,
    negativeMarksPerWrong: exam?.negativeMarksPerWrong || 0,
  });
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null); setLoading(true);
    try {
      const url = exam ? `/api/admin/exams/${exam.id}` : "/api/admin/exams";
      const method = exam ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...form,
          startTime: new Date(form.startTime).toISOString(),
          endTime: new Date(form.endTime).toISOString(),
          durationMinutes: Number(form.durationMinutes),
          passMarks: Number(form.passMarks),
          negativeMarksPerWrong: Number(form.negativeMarksPerWrong),
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      onSaved();
    } catch (e: any) {
      setErr(e.message);
    } finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 overflow-y-auto">
      <form onSubmit={onSubmit} className="card w-full max-w-2xl space-y-3 my-8">
        <h2 className="text-lg font-semibold">{exam ? "Edit exam" : "Create new exam"}</h2>
        <div>
          <label className="label">Title</label>
          <input required className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div>
          <label className="label">Description</label>
          <textarea className="input" rows={2} value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div>
          <label className="label">Instructions (shown to students before start)</label>
          <textarea className="input" rows={3} value={form.instructions || ""} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Start time</label>
            <input required type="datetime-local" className="input" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
          </div>
          <div>
            <label className="label">End time</label>
            <input required type="datetime-local" className="input" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
          </div>
          <div>
            <label className="label">Duration (minutes)</label>
            <input required type="number" min={1} className="input" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} />
          </div>
          <div>
            <label className="label">Passing percentage (%)</label>
            <input required type="number" min={0} max={100} step="0.5" className="input" value={form.passMarks} onChange={(e) => setForm({ ...form, passMarks: Number(e.target.value) })} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.negativeMarking} onChange={(e) => setForm({ ...form, negativeMarking: e.target.checked })} />
            Enable negative marking
          </label>
          {form.negativeMarking && (
            <div>
              <label className="label">Negative marks per wrong answer</label>
              <input type="number" step="0.25" min={0} className="input" value={form.negativeMarksPerWrong} onChange={(e) => setForm({ ...form, negativeMarksPerWrong: Number(e.target.value) })} />
            </div>
          )}
        </div>
        {err && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
        <p className="text-xs text-slate-500">Max marks and total questions are computed automatically from the question bank. Passing percentage is based on the final score.</p>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary">{loading ? "Saving..." : exam ? "Save changes" : "Create exam"}</button>
        </div>
      </form>
    </div>
  );
}
