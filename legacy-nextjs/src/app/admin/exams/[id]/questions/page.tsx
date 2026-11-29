"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

interface Option {
  id: number;
  optionLabel: string;
  optionText: string;
  isCorrect: boolean;
}
interface Question {
  id: number;
  questionText: string;
  marks: number;
  sortOrder: number;
  options: Option[];
}
interface Exam {
  id: number;
  title: string;
  description: string | null;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  maxMarks: number;
  passMarks: number;
  totalQuestions: number;
}

export default function QuestionBankPage() {
  const params = useParams<{ id: string }>();
  const examId = parseInt(params.id);
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [editing, setEditing] = useState<Question | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [examRes, qRes] = await Promise.all([
        fetch(`/api/admin/exams/${examId}`, { credentials: "include" }).then((r) => r.json()),
        fetch(`/api/admin/exams/${examId}/questions`, { credentials: "include" }).then((r) => r.json()),
      ]);
      if (examRes.exam) setExam(examRes.exam);
      setQuestions(qRes.questions || examRes.questions || []);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [examId]);

  async function deleteQ(q: Question) {
    if (!confirm("Delete this question?")) return;
    const res = await fetch(`/api/admin/questions/${q.id}`, { method: "DELETE", credentials: "include" });
    if (!res.ok) { const d = await res.json(); alert(d.error); return; }
    load();
  }

  if (loading) return <div className="mx-auto max-w-6xl px-6 py-8">Loading...</div>;
  if (err) return <div className="mx-auto max-w-6xl px-6 py-8 text-red-600">{err}</div>;
  if (!exam) return <div className="mx-auto max-w-6xl px-6 py-8">Exam not found.</div>;

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/admin/exams" className="text-sm text-indigo-600 hover:underline">← Back to exams</Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Question Bank: {exam.title}</h1>
          <p className="text-sm text-slate-600">Total: {questions.length} questions • Max marks: {exam.maxMarks} • Passing percentage: {exam.passMarks}%</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">+ Add question</button>
      </div>

      {questions.length === 0 ? (
        <div className="card text-center py-12 text-slate-500">
          No questions yet. Add the first question to get started.
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q, idx) => (
            <div key={q.id} className="card">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>Q{idx + 1}.</span>
                    <span>{Number(q.marks)} marks</span>
                  </div>
                  <p className="mt-1 font-medium text-slate-900 whitespace-pre-wrap">{q.questionText}</p>
                  <ul className="mt-3 space-y-1 text-sm">
                    {q.options.map((o) => (
                      <li key={o.id} className={`flex gap-2 ${o.isCorrect ? "text-emerald-700 font-semibold" : "text-slate-700"}`}>
                        <span>{o.optionLabel}.</span>
                        <span>{o.optionText}</span>
                        {o.isCorrect && <span className="text-xs text-emerald-600">✓ correct</span>}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex flex-col gap-1">
                  <button onClick={() => setEditing(q)} className="rounded bg-slate-600 px-2 py-1 text-xs text-white hover:bg-slate-700">Edit</button>
                  <button onClick={() => deleteQ(q)} className="rounded bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-700">Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAdd && (
        <QuestionModal
          examId={examId}
          onClose={() => setShowAdd(false)}
          onSaved={() => { setShowAdd(false); load(); }}
        />
      )}
      {editing && (
        <QuestionModal
          examId={examId}
          existing={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
        />
      )}
    </div>
  );
}

function QuestionModal({ examId, existing, onClose, onSaved }: { examId: number; existing?: Question | null; onClose: () => void; onSaved: () => void }) {
  const [questionText, setQuestionText] = useState(existing?.questionText || "");
  const [marks, setMarks] = useState<number>(existing?.marks ?? 1);
  const [opts, setOpts] = useState<{ optionLabel: string; optionText: string; isCorrect: boolean }[]>(
    existing?.options
      ? existing.options.map((o) => ({ optionLabel: o.optionLabel, optionText: o.optionText, isCorrect: o.isCorrect }))
      : [
          { optionLabel: "A", optionText: "", isCorrect: false },
          { optionLabel: "B", optionText: "", isCorrect: false },
          { optionLabel: "C", optionText: "", isCorrect: false },
          { optionLabel: "D", optionText: "", isCorrect: false },
        ]
  );
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function setOpt(idx: number, patch: Partial<{ optionLabel: string; optionText: string; isCorrect: boolean }>) {
    setOpts((prev) => prev.map((o, i) => (i === idx ? { ...o, ...patch } : o)));
  }
  function setCorrect(idx: number) {
    setOpts((prev) => prev.map((o, i) => ({ ...o, isCorrect: i === idx })));
  }
  function addOption() {
    const nextLabel = String.fromCharCode(65 + opts.length);
    setOpts((prev) => [...prev, { optionLabel: nextLabel, optionText: "", isCorrect: false }]);
  }
  function removeOption(idx: number) {
    setOpts((prev) => prev.filter((_, i) => i !== idx).map((o, i) => ({ ...o, optionLabel: String.fromCharCode(65 + i) })));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const correctCount = opts.filter((o) => o.isCorrect).length;
    if (!questionText.trim()) return setErr("Question text is required.");
    if (opts.length < 2) return setErr("Add at least 2 options.");
    if (correctCount !== 1) return setErr("Mark exactly one option as correct.");
    if (opts.some((o) => !o.optionText.trim())) return setErr("All options must have text.");
    setLoading(true);
    try {
      let res;
      if (existing) {
        res = await fetch(`/api/admin/questions/${existing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ questionText, marks, options: opts }),
        });
      } else {
        res = await fetch(`/api/admin/exams/${examId}/questions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ questionText, marks, questionType: "MCQ", opts }),
        });
      }
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      onSaved();
    } catch (e: any) {
      setErr(e.message);
    } finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 overflow-y-auto">
      <form onSubmit={onSubmit} className="card w-full max-w-2xl my-8 space-y-3">
        <h2 className="text-lg font-semibold">{existing ? "Edit question" : "Add new question"}</h2>
        <div>
          <label className="label">Question text</label>
          <textarea required className="input" rows={3} value={questionText} onChange={(e) => setQuestionText(e.target.value)} />
        </div>
        <div>
          <label className="label">Marks</label>
          <input required type="number" min={0} step="0.5" className="input max-w-[100px]" value={marks} onChange={(e) => setMarks(Number(e.target.value))} />
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="label !mb-0">Options</label>
            <button type="button" onClick={addOption} className="text-xs text-indigo-600 hover:underline">+ Add option</button>
          </div>
          <div className="space-y-2">
            {opts.map((o, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="correct"
                  checked={o.isCorrect}
                  onChange={() => setCorrect(idx)}
                  title="Mark as correct"
                />
                <input
                  className="input w-16 text-center"
                  value={o.optionLabel}
                  onChange={(e) => setOpt(idx, { optionLabel: e.target.value })}
                />
                <input
                  className="input flex-1"
                  placeholder={`Option ${o.optionLabel}`}
                  value={o.optionText}
                  onChange={(e) => setOpt(idx, { optionText: e.target.value })}
                />
                {opts.length > 2 && (
                  <button type="button" onClick={() => removeOption(idx)} className="text-red-600 text-xs">Remove</button>
                )}
              </div>
            ))}
          </div>
        </div>
        {err && <div className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary">{loading ? "Saving..." : existing ? "Save" : "Add question"}</button>
        </div>
      </form>
    </div>
  );
}
