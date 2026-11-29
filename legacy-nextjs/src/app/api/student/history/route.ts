import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { examAttempts, exams, evaluations } from "@/db/schema";
import { eq, and, or } from "drizzle-orm";
import { passesExam } from "@/lib/evaluation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAuth(["STUDENT"]);
  if (auth instanceof Response) return auth;
  const studentId = auth.user.id;

  const rows = await db
    .select({
      attemptId: examAttempts.id,
      examId: examAttempts.examId,
      startTime: examAttempts.startTime,
      endTime: examAttempts.endTime,
      deadline: examAttempts.deadline,
      status: examAttempts.status,
      submissionType: examAttempts.submissionType,
      examTitle: exams.title,
      maxMarks: exams.maxMarks,
      passMarks: exams.passMarks,
      resultPublished: exams.resultPublished,
    })
    .from(examAttempts)
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .where(eq(examAttempts.studentId, studentId))
    .orderBy(examAttempts.startTime);

  // attach evaluation summary if it exists
  const attemptIds = rows.map((r) => r.attemptId);
  let evals: any[] = [];
  if (attemptIds.length) {
    const { inArray } = await import("drizzle-orm");
    evals = await db
      .select()
      .from(evaluations)
      .where(inArray(evaluations.attemptId, attemptIds));
  }
  const evalByAttempt = new Map<number, (typeof evals)[0]>();
  for (const e of evals) evalByAttempt.set(e.attemptId, e);

  const out = rows.map((r) => {
    const ev = evalByAttempt.get(r.attemptId);
    return {
      ...r,
      totalMarks: ev ? Number(ev.totalMarks) : null,
      percentage: ev ? Number(ev.percentage) : null,
      isPassed: ev ? passesExam(Number(ev.percentage), Number(r.passMarks)) : null,
      correctCount: ev ? ev.correctCount : null,
      wrongCount: ev ? ev.wrongCount : null,
      unansweredCount: ev ? ev.unansweredCount : null,
    };
  });

  return Response.json({ history: out });
}
