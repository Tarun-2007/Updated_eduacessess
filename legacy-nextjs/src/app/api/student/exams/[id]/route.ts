import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { exams, questions, options, examAttempts } from "@/db/schema";
import { eq, and, inArray } from "drizzle-orm";
import { computeExamStatus, canStudentStartExam } from "@/lib/exam-status";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["STUDENT"]);
  if (auth instanceof Response) return auth;
  const studentId = auth.user.id;
  const { id } = await params;
  const examId = parseInt(id);
  const [exam] = await db.select().from(exams).where(eq(exams.id, examId)).limit(1);
  if (!exam) return Response.json({ error: "Exam not found." }, { status: 404 });
  if (exam.isCancelled) return Response.json({ error: "This exam has been cancelled." }, { status: 404 });

  const [attempt] = await db
    .select()
    .from(examAttempts)
    .where(and(eq(examAttempts.examId, examId), eq(examAttempts.studentId, studentId)))
    .limit(1);

  const examStatus = computeExamStatus(exam);
  const startable = canStudentStartExam(exam, attempt);

  const qs = await db
    .select({
      id: questions.id,
      questionText: questions.questionText,
      marks: questions.marks,
      questionType: questions.questionType,
      sortOrder: questions.sortOrder,
    })
    .from(questions)
    .where(eq(questions.examId, examId))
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
        // NOTE: do NOT expose isCorrect to students
      })
      .from(options)
      .where(inArray(options.questionId, qIds));
  }
  const questionsOut = qs.map((q) => ({
    ...q,
    options: optsList.filter((o) => o.questionId === q.id),
  }));

  return Response.json({
    exam: {
      id: exam.id,
      title: exam.title,
      description: exam.description,
      instructions: exam.instructions,
      startTime: exam.startTime,
      endTime: exam.endTime,
      durationMinutes: exam.durationMinutes,
      maxMarks: exam.maxMarks,
      passMarks: exam.passMarks,
      totalQuestions: exam.totalQuestions,
      examStatus,
    },
    questions: questionsOut,
    attempt: attempt
      ? {
          id: attempt.id,
          status: attempt.status,
          startTime: attempt.startTime,
          deadline: attempt.deadline,
          endTime: attempt.endTime,
        }
      : null,
    canStart: startable.allowed,
    startReason: startable.reason,
  });
}
