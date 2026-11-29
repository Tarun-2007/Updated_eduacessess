import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { exams, examAttempts } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import {
  canStudentStartExam,
  computeAttemptDeadline,
} from "@/lib/exam-status";

export const dynamic = "force-dynamic";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["STUDENT"]);
  if (auth instanceof Response) return auth;
  const studentId = auth.user.id;
  const { id } = await params;
  const examId = parseInt(id);

  try {
    const [exam] = await db.select().from(exams).where(eq(exams.id, examId)).limit(1);
    if (!exam) return Response.json({ error: "Exam not found." }, { status: 404 });

    // Check existing attempt (race condition handled via unique constraint)
    const [existing] = await db
      .select()
      .from(examAttempts)
      .where(and(eq(examAttempts.examId, examId), eq(examAttempts.studentId, studentId)))
      .limit(1);

    const chk = canStudentStartExam(exam, existing);
    if (!chk.allowed) {
      return Response.json({ error: chk.reason }, { status: 400 });
    }

    // If existing attempt is still in progress and deadline hasn't passed, resume it
    const now = new Date();
    if (existing && existing.status === "IN_PROGRESS") {
      if (new Date(existing.deadline) > now) {
        return Response.json({
          attempt: {
            id: existing.id,
            startTime: existing.startTime,
            deadline: existing.deadline,
            status: existing.status,
            resuming: true,
          },
        });
      } else {
        // Deadline passed but not finalized; mark as AUTO_SUBMITTED and evaluate
        await finalizeExpiredAttempt(existing.id);
        return Response.json(
          { error: "Your previous attempt has expired and was auto-submitted." },
          { status: 400 }
        );
      }
    }

    // Create new attempt (server time authoritative)
    const startTime = new Date();
    const deadline = computeAttemptDeadline(exam, startTime);

    const inserted = await db
      .insert(examAttempts)
      .values({
        examId,
        studentId,
        startTime,
        deadline,
        status: "IN_PROGRESS",
      })
      .returning();

    return Response.json({
      attempt: {
        id: inserted[0].id,
        startTime: inserted[0].startTime,
        deadline: inserted[0].deadline,
        status: inserted[0].status,
        resuming: false,
      },
    });
  } catch (e: any) {
    // Unique constraint violation: race condition, fetch existing
    if (e?.message?.includes("uniq_attempt_exam_student") || (e.code === "23505")) {
      const [existing] = await db
        .select()
        .from(examAttempts)
        .where(and(eq(examAttempts.examId, examId), eq(examAttempts.studentId, studentId)))
        .limit(1);
      if (existing) {
        if (existing.status === "IN_PROGRESS" && new Date(existing.deadline) > new Date()) {
          return Response.json({
            attempt: { id: existing.id, startTime: existing.startTime, deadline: existing.deadline, status: existing.status, resuming: true },
          });
        }
      }
    }
    return Response.json({ error: e.message || "Could not start exam." }, { status: 500 });
  }
}

async function finalizeExpiredAttempt(attemptId: number) {
  await db
    .update(examAttempts)
    .set({
      status: "AUTO_SUBMITTED",
      submissionType: "AUTO_SCHEDULE_END",
      endTime: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(examAttempts.id, attemptId));
  const { evaluateAttempt } = await import("@/lib/evaluation");
  await evaluateAttempt(attemptId);
}
