import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { exams, examAttempts } from "@/db/schema";
import { eq, and } from "drizzle-orm";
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
      instructions: exams.instructions,
      startTime: exams.startTime,
      endTime: exams.endTime,
      durationMinutes: exams.durationMinutes,
      maxMarks: exams.maxMarks,
      passMarks: exams.passMarks,
      isActive: exams.isActive,
      isCancelled: exams.isCancelled,
      resultPublished: exams.resultPublished,
      totalQuestions: exams.totalQuestions,
    })
    .from(exams)
    .orderBy(exams.startTime);

  const myAttempts = await db
    .select()
    .from(examAttempts)
    .where(eq(examAttempts.studentId, studentId));
  const attemptByExam = new Map<number, (typeof myAttempts)[0]>();
  for (const a of myAttempts) attemptByExam.set(a.examId, a);

  const out = allExams
    .filter((e) => !e.isCancelled)
    .map((e) => {
      const examStatus = computeExamStatus(e);
      const a = attemptByExam.get(e.id);
      let studentStatus: string = examStatus;
      if (a) {
        studentStatus = a.status; // IN_PROGRESS, SUBMITTED, AUTO_SUBMITTED, EVALUATED, RESULT_PUBLISHED
      } else if (examStatus === "CANCELLED") {
        studentStatus = "CANCELLED";
      } else if (examStatus === "EXPIRED") {
        studentStatus = "EXPIRED";
      }
      return {
        ...e,
        examStatus,
        studentStatus,
        attemptId: a?.id || null,
      };
    });

  return Response.json({ exams: out });
}
