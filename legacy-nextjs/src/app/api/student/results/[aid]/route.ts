import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { examAttempts, exams, evaluations, questions, options, submittedAnswers } from "@/db/schema";
import { eq, and, inArray } from "drizzle-orm";
import { passesExam } from "@/lib/evaluation";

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
  if (!exam.resultPublished) {
    return Response.json({ error: "Results are not yet published for this exam." }, { status: 403 });
  }

  const [ev] = await db
    .select()
    .from(evaluations)
    .where(eq(evaluations.attemptId, attemptId))
    .limit(1);
  if (!ev) return Response.json({ error: "Evaluation not found." }, { status: 404 });

  // Build details with correct answers revealed (result published)
  const qs = await db
    .select()
    .from(questions)
    .where(eq(questions.examId, exam.id))
    .orderBy(questions.sortOrder);
  const qIds = qs.map((q) => q.id);
  let allOpts: any[] = [];
  if (qIds.length) {
    allOpts = await db.select().from(options).where(inArray(options.questionId, qIds));
  }
  const sub = await db
    .select()
    .from(submittedAnswers)
    .where(eq(submittedAnswers.attemptId, attemptId));
  const subByQ = new Map<number, number | null>();
  for (const s of sub) subByQ.set(s.questionId, s.selectedOptionId);

  const details = qs.map((q) => {
    const opts = allOpts.filter((o) => o.questionId === q.id);
    const correctOpt = opts.find((o) => o.isCorrect);
    const selected = subByQ.get(q.id) ?? null;
    const selectedOpt = opts.find((o) => o.id === selected) || null;
    const isCorrect = correctOpt && selected === correctOpt.id;
    return {
      questionId: q.id,
      questionText: q.questionText,
      marks: Number(q.marks),
      marksAwarded: isCorrect ? Number(q.marks) : 0,
      isCorrect: !!isCorrect,
      selectedOptionId: selected,
      selectedOptionLabel: selectedOpt?.optionLabel || null,
      selectedOptionText: selectedOpt?.optionText || null,
      correctOptionId: correctOpt?.id || null,
      correctOptionLabel: correctOpt?.optionLabel || null,
      correctOptionText: correctOpt?.optionText || null,
      options: opts.map((o) => ({
        id: o.id,
        optionLabel: o.optionLabel,
        optionText: o.optionText,
        isCorrect: o.isCorrect,
      })),
    };
  });

  return Response.json({
    exam: {
      id: exam.id,
      title: exam.title,
      maxMarks: Number(exam.maxMarks),
      passMarks: Number(exam.passMarks),
    },
    attempt: {
      id: attempt.id,
      startTime: attempt.startTime,
      endTime: attempt.endTime,
      submissionType: attempt.submissionType,
    },
    evaluation: {
      totalMarks: Number(ev.totalMarks),
      maxMarks: Number(ev.maxMarks),
      percentage: Number(ev.percentage),
      isPassed: passesExam(Number(ev.percentage), Number(exam.passMarks)),
      correctCount: ev.correctCount,
      wrongCount: ev.wrongCount,
      unansweredCount: ev.unansweredCount,
    },
    details,
  });
}
