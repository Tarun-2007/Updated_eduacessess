import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { evaluations, examAttempts, exams, users, submittedAnswers, questions, options } from "@/db/schema";
import { eq, and, inArray } from "drizzle-orm";
import { evaluateAttempt, manuallyUpdateMarks, passesExam } from "@/lib/evaluation";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const evalId = parseInt(id);
  const [ev] = await db
    .select()
    .from(evaluations)
    .where(eq(evaluations.id, evalId))
    .limit(1);
  if (!ev) return Response.json({ error: "Evaluation not found." }, { status: 404 });

  const [attempt] = await db
    .select()
    .from(examAttempts)
    .where(eq(examAttempts.id, ev.attemptId))
    .limit(1);
  const [exam] = await db.select().from(exams).where(eq(exams.id, attempt.examId)).limit(1);
  const [student] = await db
    .select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
    })
    .from(users)
    .where(eq(users.id, attempt.studentId))
    .limit(1);

  // Fetch submitted answers with questions and correct options for detail view
  const submitted = await db
    .select({
      sa: submittedAnswers,
      q: { id: questions.id, questionText: questions.questionText, marks: questions.marks },
    })
    .from(submittedAnswers)
    .innerJoin(questions, eq(questions.id, submittedAnswers.questionId))
    .where(eq(submittedAnswers.attemptId, attempt.id));

  const qIds = submitted.map((s) => s.q.id);
  let allOpts: any[] = [];
  if (qIds.length) {
    allOpts = await db.select().from(options).where(inArray(options.questionId, qIds));
  }
  const details = submitted.map((s) => {
    const opts = allOpts.filter((o) => o.questionId === s.q.id);
    const selected = s.sa.selectedOptionId;
    const correctOpt = opts.find((o) => o.isCorrect);
    const selectedOpt = opts.find((o) => o.id === selected);
    const isCorrect = correctOpt && selected === correctOpt.id;
    return {
      questionId: s.q.id,
      questionText: s.q.questionText,
      marks: Number(s.q.marks),
      marksAwarded: isCorrect ? Number(s.q.marks) : 0,
      isCorrect: !!isCorrect,
      selectedOptionId: selected,
      selectedOptionLabel: selectedOpt?.optionLabel || null,
      selectedOptionText: selectedOpt?.optionText || null,
      correctOptionId: correctOpt?.id || null,
      correctOptionLabel: correctOpt?.optionLabel || null,
      correctOptionText: correctOpt?.optionText || null,
    };
  });

  // Include unanswered questions too
  const allExamQs = await db
    .select({ id: questions.id, questionText: questions.questionText, marks: questions.marks })
    .from(questions)
    .where(eq(questions.examId, exam.id));
  const answeredQIds = new Set(details.map((d) => d.questionId));
  for (const q of allExamQs) {
    if (!answeredQIds.has(q.id)) {
      const opts = allOpts.filter((o) => o.questionId === q.id);
      const correctOpt = opts.find((o) => o.isCorrect);
      details.push({
        questionId: q.id,
        questionText: q.questionText,
        marks: Number(q.marks),
        marksAwarded: 0,
        isCorrect: false,
        selectedOptionId: null,
        selectedOptionLabel: null,
        selectedOptionText: null,
        correctOptionId: correctOpt?.id || null,
        correctOptionLabel: correctOpt?.optionLabel || null,
        correctOptionText: correctOpt?.optionText || null,
      });
    }
  }

  return Response.json({
    evaluation: {
      id: ev.id,
      totalMarks: Number(ev.totalMarks),
      maxMarks: Number(ev.maxMarks),
      percentage: Number(ev.percentage),
      isPassed: passesExam(Number(ev.percentage), Number(exam.passMarks)),
      correctCount: ev.correctCount,
      wrongCount: ev.wrongCount,
      unansweredCount: ev.unansweredCount,
      evaluatedAt: ev.evaluatedAt,
      auditLog: ev.auditLog,
    },
    attempt: {
      id: attempt.id,
      startTime: attempt.startTime,
      endTime: attempt.endTime,
      status: attempt.status,
      submissionType: attempt.submissionType,
      deadline: attempt.deadline,
    },
    exam: { id: exam.id, title: exam.title, passMarks: exam.passMarks, maxMarks: exam.maxMarks, resultPublished: exam.resultPublished },
    student,
    details,
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const evalId = parseInt(id);
  try {
    const body = await req.json();
    if (body.action === "reevaluate") {
      const [ev] = await db
        .select({ attemptId: evaluations.attemptId })
        .from(evaluations)
        .where(eq(evaluations.id, evalId))
        .limit(1);
      if (!ev) return Response.json({ error: "Evaluation not found." }, { status: 404 });
      const result = await evaluateAttempt(ev.attemptId, auth.user.id);
      return Response.json({ ok: true, result });
    }
    if (body.action === "updateMarks") {
      if (typeof body.totalMarks !== "number") {
        return Response.json({ error: "totalMarks is required as a number." }, { status: 400 });
      }
      const res = await manuallyUpdateMarks(evalId, body.totalMarks, auth.user.id, body.reason);
      return Response.json({ ok: true, ...res });
    }
    return Response.json({ error: "Unknown action." }, { status: 400 });
  } catch (e: any) {
    return Response.json({ error: e.message || "Action failed." }, { status: 500 });
  }
}
