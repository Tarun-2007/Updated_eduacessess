"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { formatDuration } from "@/lib/exam-status";

interface Option {
  id: number;
  optionLabel: string;
  optionText: string;
}
interface Question {
  id: number;
  questionText: string;
  marks: number;
  sortOrder: number;
  options: Option[];
}
interface ExamData {
  exam: {
    id: number;
    title: string;
    description: string;
    instructions: string | null;
    startTime: string;
    endTime: string;
    durationMinutes: number;
    maxMarks: number;
    passMarks: number;
    totalQuestions: number;
    examStatus: string;
  };
  questions: Question[];
  attempt: {
    id: number;
    status: string;
    startTime: string;
    deadline: string;
    endTime: string | null;
  } | null;
  canStart: boolean;
  startReason?: string;
}
interface AttemptState {
  attempt: {
    id: number;
    examId: number;
    startTime: string;
    deadline: string;
    endTime: string | null;
    status: string;
  };
  exam: ExamData["exam"];
  questions: Question[];
  answers: Record<number, number | null>;
  serverNow: string;
  finalized: boolean;
}

type Phase = "LOADING" | "INSTRUCTIONS" | "STARTING" | "IN_EXAM" | "SUBMITTING" | "SUBMITTED" | "ERROR";

async function exitDocumentFullscreen() {
  if (document.fullscreenElement) {
    await document.exitFullscreen?.().catch(() => {});
  }
}

export default function TakeExamPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const examId = parseInt(params.id);
  const [phase, setPhase] = useState<Phase>("LOADING");
  const [examData, setExamData] = useState<ExamData | null>(null);
  const [attemptState, setAttemptState] = useState<AttemptState | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number | null>>({});
  const [remainingMs, setRemainingMs] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [fullscreenError, setFullscreenError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [networkWarning, setNetworkWarning] = useState(false);
  const suppressFullscreenExitRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  // compute deadline offset in ms (server-relative)
  const deadlineRef = useRef<number>(0);

  // Load exam details
  useEffect(() => {
    fetch(`/api/student/exams/${examId}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) {
          setError(d.error);
          setPhase("ERROR");
          return;
        }
        setExamData(d);
        if (d.attempt && (d.attempt.status === "IN_PROGRESS")) {
          // Resuming must wait for a click so the browser allows fullscreen.
          setPhase("INSTRUCTIONS");
        } else if (d.attempt) {
          // Already finished
          setPhase("SUBMITTED");
          setSubmitMsg(`This exam was already ${d.attempt.status.replace(/_/g, " ").toLowerCase()}.`);
        } else {
          setPhase("INSTRUCTIONS");
        }
      })
      .catch((e) => {
        setError(e.message);
        setPhase("ERROR");
      });
  }, [examId]);

  async function loadAttempt(attemptId: number) {
    try {
      const res = await fetch(`/api/student/attempts/${attemptId}`, { credentials: "include" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not resume exam.");
        await exitDocumentFullscreen();
        setPhase("ERROR");
        return;
      }
      if (data.finalized) {
        await exitDocumentFullscreen();
        setPhase("SUBMITTED");
        setSubmitMsg(`This exam was already ${data.attempt.status.replace(/_/g, " ").toLowerCase()}.`);
        return;
      }
      setAttemptState(data);
      setAnswers(data.answers || {});
      deadlineRef.current = new Date(data.attempt.deadline).getTime();
      setPhase("IN_EXAM");
    } catch (e: any) {
      await exitDocumentFullscreen();
      setError(e.message);
      setPhase("ERROR");
    }
  }

  async function startExam() {
    setFullscreenError(null);
    const fullscreenRequest = requestFs();
    setPhase("STARTING");
    if (!(await fullscreenRequest)) {
      setFullscreenError("Fullscreen could not be started. Please allow it in your browser and try again.");
      setPhase("INSTRUCTIONS");
      return;
    }

    try {
      const res = await fetch(`/api/student/exams/${examId}/start`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        await exitDocumentFullscreen();
        setError(data.error || "Could not start exam.");
        setPhase("ERROR");
        return;
      }
      await loadAttempt(data.attempt.id);
    } catch (e: any) {
      await exitDocumentFullscreen();
      setError(e.message);
      setPhase("ERROR");
    }
  }

  const requestFs = useCallback(() => {
    if (document.fullscreenElement) return Promise.resolve(true);
    const root = document.querySelector("main") ?? document.documentElement;
    if (!root.requestFullscreen) return Promise.resolve(false);
    return root.requestFullscreen().then(
      () => Boolean(document.fullscreenElement),
      () => false,
    );
  }, []);

  // Timer
  useEffect(() => {
    if (phase !== "IN_EXAM") return;
    const tick = () => {
      const now = Date.now();
      const rem = deadlineRef.current - now;
      setRemainingMs(rem);
      if (rem <= 0) {
        handleAutoSubmit("AUTO_TIMER");
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Fullscreen change detection
  useEffect(() => {
    if (phase !== "IN_EXAM") return;
    const onChange = () => {
      if (!document.fullscreenElement && !suppressFullscreenExitRef.current) {
        // Student exited fullscreen
        handleAutoSubmit("AUTO_FULLSCREEN", "Fullscreen exited — submitting your exam automatically.");
      }
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Offline detection
  useEffect(() => {
    if (phase !== "IN_EXAM") return;
    const onOnline = () => setNetworkWarning(false);
    const onOffline = () => setNetworkWarning(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [phase]);

  // Save answer
  const saveAnswer = useCallback(async (questionId: number, selectedOptionId: number | null) => {
    if (!attemptState) return;
    setAnswers((prev) => ({ ...prev, [questionId]: selectedOptionId }));
    try {
      const res = await fetch(`/api/student/attempts/${attemptState.attempt.id}/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ questionId, selectedOptionId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (res.status === 400 && data.error?.toLowerCase().includes("time")) {
          await handleAutoSubmit("AUTO_TIMER");
          return;
        }
        setNetworkWarning(true);
      } else {
        setNetworkWarning(false);
      }
    } catch {
      setNetworkWarning(true);
    }
  }, [attemptState]);

  async function handleAutoSubmit(reason: "AUTO_TIMER" | "AUTO_FULLSCREEN", userMsg?: string) {
    if (submitting) return;
    setSubmitting(true);
    if (userMsg) setSubmitMsg(userMsg);
    else if (reason === "AUTO_TIMER") setSubmitMsg("Time is up! Submitting your exam automatically.");
    try {
      await doSubmit(reason);
    } finally {
      setSubmitting(false);
    }
  }

  async function doSubmit(submissionType: "MANUAL" | "AUTO_TIMER" | "AUTO_FULLSCREEN") {
    if (!attemptState) return;
    try {
      const res = await fetch(`/api/student/attempts/${attemptState.attempt.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ submissionType }),
      });
      const data = await res.json();
      if (!res.ok && !data.alreadySubmitted) {
        suppressFullscreenExitRef.current = true;
        await exitDocumentFullscreen();
        setError(data.error || "Submission failed.");
        setPhase("ERROR");
        return;
      }
      suppressFullscreenExitRef.current = true;
      await exitDocumentFullscreen();
      setPhase("SUBMITTED");
      setSubmitMsg(userSubmittedMsg(submissionType));
    } catch (e) {
      suppressFullscreenExitRef.current = true;
      await exitDocumentFullscreen();
      setError(e instanceof Error ? e.message : "Submission failed.");
      setPhase("ERROR");
    }
  }

  function userSubmittedMsg(t: string) {
    if (t === "AUTO_FULLSCREEN") return "You exited fullscreen mode. Your exam was submitted automatically.";
    if (t === "AUTO_TIMER") return "The examination timer has ended. Your answers have been submitted.";
    return "Your exam has been submitted successfully.";
  }

  async function handleManualSubmit() {
    setShowSubmitConfirm(false);
    setSubmitting(true);
    setSubmitMsg("Submitting your exam...");
    try {
      await doSubmit("MANUAL");
    } finally {
      setSubmitting(false);
    }
  }

  if (phase === "LOADING") {
    return <div className="mx-auto max-w-3xl px-6 py-12"><p>Loading exam...</p></div>;
  }
  if (phase === "STARTING") {
    return <div className="mx-auto max-w-3xl px-6 py-12"><p>Entering fullscreen and starting exam...</p></div>;
  }
  if (phase === "ERROR") {
    return (
      <div className="mx-auto max-w-2xl px-6 py-12">
        <div className="card">
          <h1 className="text-xl font-semibold text-red-700">Unable to access exam</h1>
          <p className="mt-2 text-slate-700">{error}</p>
          <Link href="/student/exams" className="btn-secondary mt-4">Back to exams</Link>
        </div>
      </div>
    );
  }
  if (phase === "SUBMITTED") {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16">
        <div className="card text-center">
          <div className="mx-auto h-14 w-14 rounded-full bg-emerald-100 flex items-center justify-center">
            <svg className="h-7 w-7 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Exam submitted</h1>
          <p className="mt-2 text-slate-600">{submitMsg}</p>
          <p className="mt-2 text-sm text-slate-500">Your answers have been recorded. You can view your result once published by the administrator.</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/student/dashboard" className="btn-primary">Go to dashboard</Link>
            <Link href="/student/history" className="btn-secondary">View history</Link>
          </div>
        </div>
      </div>
    );
  }
  if (phase === "INSTRUCTIONS" && examData) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div className="card space-y-4">
          <h1 className="text-2xl font-bold text-slate-900">{examData.exam.title}</h1>
          <p className="text-slate-600">Please read the following instructions carefully before starting.</p>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-md bg-slate-50 p-3"><span className="font-semibold">Duration:</span> {examData.exam.durationMinutes} minutes</div>
            <div className="rounded-md bg-slate-50 p-3"><span className="font-semibold">Questions:</span> {examData.exam.totalQuestions}</div>
            <div className="rounded-md bg-slate-50 p-3"><span className="font-semibold">Max marks:</span> {examData.exam.maxMarks}</div>
            <div className="rounded-md bg-slate-50 p-3"><span className="font-semibold">Pass percentage:</span> {examData.exam.passMarks}%</div>
          </div>
          <div className="rounded-md bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900 space-y-2">
            <p><strong>Important:</strong></p>
            <ul className="list-disc pl-5 space-y-1">
              <li>The exam will run in <strong>fullscreen mode</strong>. Exiting fullscreen will automatically submit your exam.</li>
              <li>Your answers are saved automatically when you select an option.</li>
              <li>The timer is server-authoritative. When the timer reaches zero, your exam will be auto-submitted.</li>
              <li>If the scheduled exam end time arrives before the duration elapses, your exam ends at the scheduled time.</li>
              <li>You cannot modify answers after submission.</li>
              <li>Do not refresh the page — you can resume and the timer continues from the server deadline.</li>
            </ul>
          </div>
          {examData.exam.instructions && (
            <div>
              <h3 className="font-semibold text-slate-900">Exam instructions</h3>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{examData.exam.instructions}</p>
            </div>
          )}
          {!examData.canStart && (
            <div className="rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-700">{examData.startReason}</div>
          )}
          {fullscreenError && (
            <div role="alert" className="rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-700">{fullscreenError}</div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Link href="/student/exams" className="btn-secondary">Cancel</Link>
            <button onClick={startExam} disabled={!examData.canStart} className="btn-primary">
              {examData.attempt?.status === "IN_PROGRESS" ? "Resume Exam" : "Start Exam"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // IN_EXAM
  if (!attemptState) return null;
  const questions = attemptState.questions;
  const q = questions[currentIdx];
  const answeredCount = Object.values(answers).filter((v) => v !== null && v !== undefined).length;

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Exam toolbar */}
      <div className="border-b border-slate-200 bg-slate-900 text-white px-6 py-3 flex items-center justify-between">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-400">Now taking</div>
          <div className="font-semibold">{attemptState.exam.title}</div>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-center">
            <div className="text-xs text-slate-400">Answered</div>
            <div className="font-semibold">{answeredCount} / {questions.length}</div>
          </div>
          <div className="text-center">
            <div className="text-xs text-slate-400">Time remaining</div>
            <div className={`font-mono font-bold text-lg tabular-nums ${remainingMs < 60000 ? "text-red-400 animate-pulse" : ""}`}>
              {formatDuration(remainingMs)}
            </div>
          </div>
          <button
            onClick={() => setShowSubmitConfirm(true)}
            disabled={submitting}
            className="rounded-md bg-red-600 hover:bg-red-700 px-4 py-2 text-sm font-medium"
          >
            Submit Exam
          </button>
        </div>
      </div>

      {networkWarning && (
        <div className="bg-amber-50 border-b border-amber-200 px-6 py-2 text-sm text-amber-800">
          ⚠ Network issue detected. We'll keep trying to save your answers, but check your connection.
        </div>
      )}

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 p-6">
        {/* Question area */}
        <div className="max-w-3xl">
          <div className="card">
            <div className="flex items-center justify-between">
              <div className="text-sm text-slate-500">Question {currentIdx + 1} of {questions.length}</div>
              <div className="text-sm font-medium text-indigo-600">{Number(q.marks)} marks</div>
            </div>
            <h2 className="mt-3 text-lg font-semibold text-slate-900 whitespace-pre-wrap">{q.questionText}</h2>
            <div className="mt-6 space-y-2">
              {q.options.map((opt) => {
                const selected = answers[q.id] === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex gap-3 items-start p-3 rounded-md border cursor-pointer transition-colors ${
                      selected
                        ? "border-indigo-500 bg-indigo-50"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`q-${q.id}`}
                      checked={selected}
                      onChange={() => saveAnswer(q.id, opt.id)}
                      className="mt-1"
                    />
                    <div>
                      <span className="font-medium">{opt.optionLabel}.</span> {opt.optionText}
                    </div>
                  </label>
                );
              })}
            </div>
            <div className="mt-6 flex items-center justify-between">
              <button
                onClick={() => setCurrentIdx(Math.max(0, currentIdx - 1))}
                disabled={currentIdx === 0}
                className="btn-secondary"
              >
                Previous
              </button>
              {currentIdx < questions.length - 1 ? (
                <button
                  onClick={() => setCurrentIdx(Math.min(questions.length - 1, currentIdx + 1))}
                  className="btn-primary"
                >
                  Next
                </button>
              ) : (
                <button
                  onClick={() => setShowSubmitConfirm(true)}
                  className="btn-success"
                >
                  Submit
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Navigation panel */}
        <aside className="space-y-4">
          <div className="card">
            <h3 className="font-semibold text-slate-900">Questions</h3>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {questions.map((qq, idx) => {
                const isAns = answers[qq.id] !== null && answers[qq.id] !== undefined;
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={qq.id}
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 w-9 rounded-md text-sm font-medium transition-colors ${
                      isCurrent
                        ? "bg-indigo-600 text-white"
                        : isAns
                        ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                    title={`Question ${idx + 1}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-600">
              <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-emerald-200 inline-block" /> Answered</span>
              <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-slate-200 inline-block" /> Unanswered</span>
              <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-indigo-600 inline-block" /> Current</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Submit confirm */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="card max-w-md w-full">
            <h3 className="text-lg font-semibold text-slate-900">Submit exam?</h3>
            {(() => {
              const unanswered = questions.length - answeredCount;
              return unanswered > 0 ? (
                <p className="mt-2 text-sm text-amber-700">You have {unanswered} unanswered question(s). You won't be able to modify your answers after submission.</p>
              ) : (
                <p className="mt-2 text-sm text-slate-600">You have answered all questions. Are you ready to submit?</p>
              );
            })()}
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setShowSubmitConfirm(false)} className="btn-secondary" disabled={submitting}>Cancel</button>
              <button onClick={handleManualSubmit} disabled={submitting} className="btn-danger">
                {submitting ? "Submitting..." : "Yes, submit exam"}
              </button>
            </div>
          </div>
        </div>
      )}

      {submitMsg && phase === "IN_EXAM" && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="card max-w-md w-full text-center">
            <h3 className="text-lg font-semibold text-slate-900">Submitting...</h3>
            <p className="mt-2 text-sm text-slate-600">{submitMsg}</p>
          </div>
        </div>
      )}
    </div>
  );
}
