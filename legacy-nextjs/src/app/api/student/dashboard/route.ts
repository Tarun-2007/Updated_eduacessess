import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { exams, examAttempts, evaluations } from "@/db/schema";
import { eq, count, and, or } from "drizzle-orm";
import { computeExamStatus } from "@/lib/exam-status";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAuth(["STUDENT"]);
  if (auth instanceof Response) return auth;
  const studentId = auth.user.id;

  const allExams = await db
    .select({
      id: exams.id,
      title: exams.title,
      description: exams.description,
      startTime: exams.startTime,
      endTime: exams.endTime,
      durationMinutes: exams.durationMinutes,
      maxMarks: exams.maxMarks,
      passMarks: exams.passMarks,
      isActive: exams.isActive,
      isCancelled: exams.isCancelled,
      resultPublished: exams.resultPublished,
    })
    .from(exams)
    .orderBy(exams.startTime);

  const myAttempts = await db
    .select()
    .from(examAttempts)
    .where(eq(examAttempts.studentId, studentId));
  const attemptByExam = new Map<number, (typeof myAttempts)[0]>();
  for (const a of myAttempts) attemptByExam.set(a.examId, a);

  let total = 0, upcoming = 0, available = 0, completed = 0, resultsAvailable = 0, pending = 0;
  let totalMarksEarned = 0, totalMaxMarks = 0;

  for (const e of allExams) {
    const examStatus = computeExamStatus(e);
    const a = attemptByExam.get(e.id);
    if (examStatus === "CANCELLED") continue;
    total++;
    if (a) {
      if (["SUBMITTED", "AUTO_SUBMITTED", "EVALUATED"].includes(a.status)) completed++;
      else if (a.status === "IN_PROGRESS") pending++;
      else if (a.status === "RESULT_PUBLISHED") {
        completed++;
        resultsAvailable++;
      }
    } else {
      if (examStatus === "UPCOMING") upcoming++;
      else if (examStatus === "AVAILABLE") available++;
    }
  }

  // Aggregate marks from published results
  const publishedEvals = await db
    .select({ totalMarks: evaluations.totalMarks, maxMarks: evaluations.maxMarks })
    .from(evaluations)
    .innerJoin(examAttempts, eq(examAttempts.id, evaluations.attemptId))
    .where(and(eq(examAttempts.studentId, studentId), eq(examAttempts.status, "RESULT_PUBLISHED")));
  for (const ev of publishedEvals) {
    totalMarksEarned += Number(ev.totalMarks);
    totalMaxMarks += Number(ev.maxMarks);
  }
  const averageMarks = totalMaxMarks > 0 ? (totalMarksEarned / totalMaxMarks) * 100 : 0;

  return Response.json({
    totalExams: total,
    completedExams: completed,
    upcomingExams: upcoming,
    availableExams: available,
    pendingExams: pending,
    resultsAvailable,
    averagePercentage: Number(averageMarks.toFixed(2)),
  });
}
