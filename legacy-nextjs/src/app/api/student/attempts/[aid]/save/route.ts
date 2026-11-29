import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { examAttempts, questions, options, submittedAnswers, exams } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ aid: string }> }) {
  const auth = await requireAuth(["STUDENT"]);
  if (auth instanceof Response) return auth;
  const studentId = auth.user.id;
  const { aid } = await params;
  const attemptId = parseInt(aid);

  try {
    const { questionId, selectedOptionId } = await req.json();

    const [attempt] = await db
      .select()
      .from(examAttempts)
      .where(eq(examAttempts.id, attemptId))
      .limit(1);
    if (!attempt) return Response.json({ error: "Attempt not found." }, { status: 404 });
    if (attempt.studentId !== studentId) return Response.json({ error: "Forbidden." }, { status: 403 });
    if (attempt.status !== "IN_PROGRESS") {
      return Response.json({ error: "Exam is no longer in progress." }, { status: 400 });
    }

    // Deadline enforcement
    const now = new Date();
    if (now >= new Date(attempt.deadline)) {
      // Auto-submit
      await db
        .update(examAttempts)
        .set({
          status: "AUTO_SUBMITTED",
          submissionType: "AUTO_TIMER",
          endTime: attempt.deadline,
          updatedAt: new Date(),
        })
        .where(eq(examAttempts.id, attemptId));
      const { evaluateAttempt } = await import("@/lib/evaluation");
      await evaluateAttempt(attemptId);
      return Response.json({ error: "Time is up. Exam auto-submitted." }, { status: 400 });
    }

    // Validate question belongs to this exam
    const [q] = await db
      .select()
      .from(questions)
      .where(and(eq(questions.id, questionId), eq(questions.examId, attempt.examId)))
      .limit(1);
    if (!q) return Response.json({ error: "Question not part of this exam." }, { status: 400 });

    // Validate selected option belongs to question if provided (null means unanswered)
    if (selectedOptionId !== null && selectedOptionId !== undefined) {
      const [opt] = await db
        .select()
        .from(options)
        .where(and(eq(options.id, selectedOptionId), eq(options.questionId, questionId)))
        .limit(1);
      if (!opt) return Response.json({ error: "Invalid option for this question." }, { status: 400 });
    }

    // Upsert answer
    const existing = await db
      .select()
      .from(submittedAnswers)
      .where(
        and(
          eq(submittedAnswers.attemptId, attemptId),
          eq(submittedAnswers.questionId, questionId)
        )
      )
      .limit(1);
    if (existing[0]) {
      await db
        .update(submittedAnswers)
        .set({
          selectedOptionId: selectedOptionId ?? null,
          updatedAt: new Date(),
        })
        .where(eq(submittedAnswers.id, existing[0].id));
    } else {
      await db.insert(submittedAnswers).values({
        attemptId,
        questionId,
        selectedOptionId: selectedOptionId ?? null,
      });
    }

    return Response.json({ ok: true });
  } catch (e: any) {
    return Response.json({ error: e.message || "Save failed." }, { status: 500 });
  }
}
