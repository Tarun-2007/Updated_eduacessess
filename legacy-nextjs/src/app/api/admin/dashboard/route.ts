import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { users, exams, examAttempts, evaluations } from "@/db/schema";
import { eq, count, and, or, sql, gte, lte } from "drizzle-orm";
import { computeExamStatus } from "@/lib/exam-status";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;

  const now = new Date();

  const [studentsC] = await db.select({ c: count() }).from(users).where(eq(users.role, "STUDENT"));
  const [adminsC] = await db.select({ c: count() }).from(users).where(eq(users.role, "ADMIN"));
  const [examsC] = await db.select({ c: count() }).from(exams);

  const allExams = await db.select().from(exams);
  let activeExams = 0, upcomingExams = 0, completedExams = 0;
  for (const e of allExams) {
    const s = computeExamStatus(e);
    if (s === "AVAILABLE") activeExams++;
    else if (s === "UPCOMING") upcomingExams++;
    else if (s === "EXPIRED") completedExams++;
  }

  const [subsC] = await db.select({ c: count() }).from(examAttempts);
  const [pendingC] = await db
    .select({ c: count() })
    .from(examAttempts)
    .where(eq(examAttempts.status, "IN_PROGRESS"));
  const [evalC] = await db
    .select({ c: count() })
    .from(examAttempts)
    .where(or(eq(examAttempts.status, "EVALUATED"), eq(examAttempts.status, "RESULT_PUBLISHED")));
  const [publishedC] = await db
    .select({ c: count() })
    .from(examAttempts)
    .where(eq(examAttempts.status, "RESULT_PUBLISHED"));

  // Pass/fail stats
  const allEvals = await db
    .select({
      percentage: evaluations.percentage,
      passMarks: exams.passMarks,
    })
    .from(evaluations)
    .innerJoin(examAttempts, eq(examAttempts.id, evaluations.attemptId))
    .innerJoin(exams, eq(exams.id, examAttempts.examId));
  const passed = allEvals.filter((e) => Number(e.percentage) >= Number(e.passMarks)).length;
  const failed = allEvals.length - passed;

  return Response.json({
    totalStudents: Number(studentsC.c),
    totalAdmins: Number(adminsC.c),
    totalExams: Number(examsC.c),
    activeExams,
    upcomingExams,
    completedExams,
    totalSubmissions: Number(subsC.c),
    pendingSubmissions: Number(pendingC.c),
    evaluatedSubmissions: Number(evalC.c),
    resultsPublished: Number(publishedC.c),
    passedCount: passed,
    failedCount: failed,
  });
}
