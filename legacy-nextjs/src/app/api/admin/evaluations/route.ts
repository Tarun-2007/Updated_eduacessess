import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { evaluations, examAttempts, exams, users } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { passesExam } from "@/lib/evaluation";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;
  const { searchParams } = new URL(req.url);
  const examId = searchParams.get("examId");

  const rows = await db
    .select({
      id: evaluations.id,
      attemptId: evaluations.attemptId,
      totalMarks: evaluations.totalMarks,
      maxMarks: evaluations.maxMarks,
      percentage: evaluations.percentage,
      isPassed: evaluations.isPassed,
      correctCount: evaluations.correctCount,
      wrongCount: evaluations.wrongCount,
      unansweredCount: evaluations.unansweredCount,
      evaluatedAt: evaluations.evaluatedAt,
      examTitle: exams.title,
      examId: exams.id,
      studentEmail: users.email,
      studentFirstName: users.firstName,
      studentLastName: users.lastName,
      resultPublished: exams.resultPublished,
      passMarks: exams.passMarks,
    })
    .from(evaluations)
    .innerJoin(examAttempts, eq(examAttempts.id, evaluations.attemptId))
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .innerJoin(users, eq(users.id, examAttempts.studentId))
    .where(examId ? eq(exams.id, parseInt(examId)) : undefined)
    .orderBy(desc(evaluations.evaluatedAt));

  return Response.json({
    evaluations: rows.map((row) => ({
      ...row,
      isPassed: passesExam(Number(row.percentage), Number(row.passMarks)),
    })),
  });
}
