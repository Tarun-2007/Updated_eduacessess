import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { examAttempts, exams, questions, options, submittedAnswers } from "@/db/schema";
import { eq, and, inArray } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ aid: string }> }) {
  const auth = await requireAuth(["STUDENT"]);
  if (auth instanceof Response) return auth;
  const studentId = auth.user.id;
  const { aid } = await params;
  const attemptId = parseInt(aid);

  const [attempt] = await db.select().from(examAttempts).where(eq(examAttempts.id, attemptId)).limit(1);
  if (!attempt) return Response.json({ error: "Attempt not found." }, { status: 404 });
  if (attempt.studentId !== studentId) return Response.json({ error: "Forbidden." }, { status: 403 });

  const [exam] = await db.select().from(exams).where(eq(exams.id, attempt.examId)).limit(1);

  // Server now time
  const serverNow = new Date();

  // If deadline passed and still in progress, finalize
  if (attempt.status === "IN_PROGRESS" && serverNow >= new Date(attempt.deadline)) {
    await db
      .update(examAttempts)
      .set({
        status: "AUTO_SUBMITTED",
        submissionType: "AUTO_TIMER",
        endTime: new Date(attempt.deadline),
        updatedAt: new Date(),
      })
      .where(eq(examAttempts.id, attemptId));
    const { evaluateAttempt } = await import("@/lib/evaluation");
    await evaluateAttempt(attemptId);
    return Response.json({
      attempt: { ...attempt, status: "AUTO_SUBMITTED", endTime: attempt.deadline },
      exam,
      serverNow,
      questions: [],
      answers: {},
      finalized: true,
    });
  }

  // Get questions (no correct answers)
  const qs = await db
    .select({
      id: questions.id,
      questionText: questions.questionText,
      marks: questions.marks,
      sortOrder: questions.sortOrder,
    })
    .from(questions)
    .where(eq(questions.examId, exam.id))
    .orderBy(questions.sortOrder);
  const qIds = qs.map((q) => q.id);
  let optsList: any[] = [];
  if (qIds.length) {
    optsList = await db
      .select({
        id: options.id,
        questionId: options.questionId,
        optionLabel: options.optionLabel,
        optionText: options.optionText,
      })
      .from(options)
      .where(inArray(options.questionId, qIds));
  }
  const questionsOut = qs.map((q) => ({
    ...q,
    options: optsList.filter((o) => o.questionId === q.id),
  }));

  // Saved answers
  const saved = await db
    .select({ questionId: submittedAnswers.questionId, selectedOptionId: submittedAnswers.selectedOptionId })
    .from(submittedAnswers)
    .where(eq(submittedAnswers.attemptId, attemptId));
  const answers: Record<number, number | null> = {};
  for (const s of saved) {
    answers[s.questionId] = s.selectedOptionId;
  }

  return Response.json({
    attempt: {
      id: attempt.id,
      examId: attempt.examId,
      startTime: attempt.startTime,
      deadline: attempt.deadline,
      endTime: attempt.endTime,
      status: attempt.status,
      submissionType: attempt.submissionType,
    },
    exam: {
      id: exam.id,
      title: exam.title,
      description: exam.description,
      instructions: exam.instructions,
      durationMinutes: exam.durationMinutes,
      endTime: exam.endTime,
      maxMarks: exam.maxMarks,
      passMarks: exam.passMarks,
    },
    questions: questionsOut,
    answers,
    serverNow,
    finalized: !["IN_PROGRESS"].includes(attempt.status),
  });
}
