import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { examAttempts, exams, users, evaluations } from "@/db/schema";
import { eq, like, and, or, count, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;
  const { searchParams } = new URL(req.url);
  const examId = searchParams.get("examId");
  const studentId = searchParams.get("studentId");
  const status = searchParams.get("status");
  const search = searchParams.get("search") || "";

  const conditions: any[] = [];
  if (examId) conditions.push(eq(examAttempts.examId, parseInt(examId)));
  if (studentId) conditions.push(eq(examAttempts.studentId, parseInt(studentId)));
  if (status) conditions.push(eq(examAttempts.status, status));

  const rows = await db
    .select({
      id: examAttempts.id,
      examId: examAttempts.examId,
      studentId: examAttempts.studentId,
      startTime: examAttempts.startTime,
      deadline: examAttempts.deadline,
      endTime: examAttempts.endTime,
      status: examAttempts.status,
      submissionType: examAttempts.submissionType,
      fullscreenExits: examAttempts.fullscreenExits,
      examTitle: exams.title,
      studentEmail: users.email,
      studentFirstName: users.firstName,
      studentLastName: users.lastName,
    })
    .from(examAttempts)
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .innerJoin(users, eq(users.id, examAttempts.studentId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(examAttempts.startTime))
    .limit(200);

  let filtered = rows;
  if (search) {
    const q = search.toLowerCase();
    filtered = rows.filter(
      (r) =>
        r.examTitle.toLowerCase().includes(q) ||
        r.studentEmail.toLowerCase().includes(q) ||
        `${r.studentFirstName} ${r.studentLastName}`.toLowerCase().includes(q)
    );
  }

  return Response.json({ submissions: filtered });
}
