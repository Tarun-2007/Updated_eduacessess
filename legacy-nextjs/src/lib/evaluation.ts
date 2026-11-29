import { db } from "@/db";
import { eq, and, inArray } from "drizzle-orm";
import {
  questions,
  options,
  submittedAnswers,
  examAttempts,
  evaluations,
  exams,
} from "@/db/schema";

export interface EvaluationDetail {
  questionId: number;
  marks: number;
  marksAwarded: number;
  isCorrect: boolean;
  selectedOptionId: number | null;
  correctOptionId: number | null;
}

export interface EvaluationResult {
  totalMarks: number;
  maxMarks: number;
  percentage: number;
  isPassed: boolean;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  details: EvaluationDetail[];
}

export function passesExam(percentage: number, passMarks: number): boolean {
  return percentage >= passMarks;
}

export async function evaluateAttempt(
  attemptId: number,
  operatorId?: number
): Promise<EvaluationResult> {
  // Ensure idempotent: if evaluation exists and published? We can recompute for non-published, or just return existing.
  const existing = await db
    .select()
    .from(evaluations)
    .where(eq(evaluations.attemptId, attemptId))
    .limit(1);

  const attemptRows = await db
    .select()
    .from(examAttempts)
    .where(eq(examAttempts.id, attemptId))
    .limit(1);
  const attempt = attemptRows[0];
  if (!attempt) throw new Error("Attempt not found");

  const examRows = await db
    .select()
    .from(exams)
    .where(eq(exams.id, attempt.examId))
    .limit(1);
  const exam = examRows[0];
  if (!exam) throw new Error("Exam not found");

  // Fetch all questions for the exam
  const allQuestions = await db
    .select()
    .from(questions)
    .where(eq(questions.examId, exam.id));

  // Correct options per question
  const questionIds = allQuestions.map((q) => q.id);
  const correctOpts = questionIds.length
    ? await db
        .select()
        .from(options)
        .where(and(inArray(options.questionId, questionIds), eq(options.isCorrect, true)))
    : [];
  const correctByQ = new Map<number, number>();
  for (const o of correctOpts) {
    correctByQ.set(o.questionId, o.id);
  }

  // Student's submitted answers
  const studentAnswers = questionIds.length
    ? await db
        .select()
        .from(submittedAnswers)
        .where(eq(submittedAnswers.attemptId, attemptId))
    : [];
  const ansByQ = new Map<number, number | null>();
  for (const a of studentAnswers) {
    ansByQ.set(a.questionId, a.selectedOptionId);
  }

  let totalMarks = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;
  const details: EvaluationDetail[] = [];
  let maxMarks = 0;

  for (const q of allQuestions) {
    maxMarks += Number(q.marks);
    const selected = ansByQ.get(q.id) ?? null;
    const correctOpt = correctByQ.get(q.id) ?? null;
    let marksAwarded = 0;
    let isCorrect = false;

    if (selected === null || selected === undefined) {
      unansweredCount++;
    } else if (selected === correctOpt) {
      isCorrect = true;
      correctCount++;
      marksAwarded = Number(q.marks);
      totalMarks += marksAwarded;
    } else {
      wrongCount++;
      marksAwarded = 0;
      if (exam.negativeMarking) {
        totalMarks -= Number(exam.negativeMarksPerWrong);
      }
    }
    details.push({
      questionId: q.id,
      marks: Number(q.marks),
      marksAwarded,
      isCorrect,
      selectedOptionId: selected,
      correctOptionId: correctOpt,
    });
  }

  // Clamp total marks to 0 if negative
  if (totalMarks < 0) totalMarks = 0;

  const percentage = maxMarks > 0 ? (totalMarks / maxMarks) * 100 : 0;
  const isPassed = passesExam(percentage, Number(exam.passMarks));

  const evalRecord: EvaluationResult = {
    totalMarks: Number(totalMarks.toFixed(2)),
    maxMarks: Number(maxMarks.toFixed(2)),
    percentage: Number(percentage.toFixed(2)),
    isPassed,
    correctCount,
    wrongCount,
    unansweredCount,
    details,
  };

  const auditEntry = {
    at: new Date().toISOString(),
    action: existing[0] ? "RE_EVALUATE" : "INITIAL_EVALUATE",
    operatorId: operatorId ?? null,
    totalMarks: evalRecord.totalMarks,
  };

  if (existing[0]) {
    const prevLog = (existing[0].auditLog as any[]) || [];
    await db
      .update(evaluations)
      .set({
        totalMarks: evalRecord.totalMarks,
        maxMarks: evalRecord.maxMarks,
        percentage: evalRecord.percentage,
        isPassed: evalRecord.isPassed,
        correctCount: evalRecord.correctCount,
        wrongCount: evalRecord.wrongCount,
        unansweredCount: evalRecord.unansweredCount,
        details: evalRecord.details,
        auditLog: [...prevLog, auditEntry],
        evaluatedAt: new Date(),
        updatedBy: operatorId ?? null,
      })
      .where(eq(evaluations.id, existing[0].id));
  } else {
    await db.insert(evaluations).values({
      attemptId,
      totalMarks: evalRecord.totalMarks,
      maxMarks: evalRecord.maxMarks,
      percentage: evalRecord.percentage,
      isPassed: evalRecord.isPassed,
      correctCount: evalRecord.correctCount,
      wrongCount: evalRecord.wrongCount,
      unansweredCount: evalRecord.unansweredCount,
      details: evalRecord.details,
      updatedBy: operatorId ?? null,
      auditLog: [auditEntry],
    });
  }

  // Update attempt status to EVALUATED if result not yet published
  if (attempt.status === "SUBMITTED" || attempt.status === "AUTO_SUBMITTED" || attempt.status === "IN_PROGRESS") {
    await db
      .update(examAttempts)
      .set({
        status: exam.resultPublished ? "RESULT_PUBLISHED" : "EVALUATED",
        endTime: attempt.endTime ?? new Date(),
        updatedAt: new Date(),
      })
      .where(eq(examAttempts.id, attemptId));
  }

  return evalRecord;
}

export async function manuallyUpdateMarks(
  evaluationId: number,
  newTotalMarks: number,
  operatorId: number,
  reason?: string
) {
  const existing = await db
    .select()
    .from(evaluations)
    .where(eq(evaluations.id, evaluationId))
    .limit(1);
  const evalRow = existing[0];
  if (!evalRow) throw new Error("Evaluation not found");

  const maxMarks = Number(evalRow.maxMarks);
  const clampedMarks = Math.max(0, Math.min(maxMarks, newTotalMarks));
  const percentage = maxMarks > 0 ? (clampedMarks / maxMarks) * 100 : 0;

  // Need pass marks from exam
  const [attempt] = await db
    .select()
    .from(examAttempts)
    .where(eq(examAttempts.id, evalRow.attemptId))
    .limit(1);
  const [exam] = await db
    .select()
    .from(exams)
    .where(eq(exams.id, attempt.examId))
    .limit(1);
  const isPassed = passesExam(percentage, Number(exam.passMarks));

  const prevLog = (evalRow.auditLog as any[]) || [];
  const auditEntry = {
    at: new Date().toISOString(),
    action: "MANUAL_MARKS_UPDATE",
    operatorId,
    previousMarks: Number(evalRow.totalMarks),
    newMarks: clampedMarks,
    reason: reason ?? "Manual update by administrator",
  };

  await db
    .update(evaluations)
    .set({
      totalMarks: clampedMarks,
      percentage: Number(percentage.toFixed(2)),
      isPassed,
      auditLog: [...prevLog, auditEntry],
      updatedBy: operatorId,
      evaluatedAt: new Date(),
    })
    .where(eq(evaluations.id, evaluationId));

  return { evaluationId, totalMarks: clampedMarks, percentage: Number(percentage.toFixed(2)), isPassed };
}

export async function publishResultForExam(examId: number, operatorId: number, publish: boolean) {
  // Update all attempts for this exam to RESULT_PUBLISHED if publish, else EVALUATED
  const allEvals = await db
    .select({ evalId: evaluations.id, attemptId: evaluations.attemptId })
    .from(evaluations)
    .innerJoin(examAttempts, eq(examAttempts.id, evaluations.attemptId))
    .where(eq(examAttempts.examId, examId));

  const attemptIds = allEvals.map((e) => e.attemptId);

  if (attemptIds.length) {
    await db
      .update(examAttempts)
      .set({
        status: publish ? "RESULT_PUBLISHED" : "EVALUATED",
        updatedAt: new Date(),
      })
      .where(inArray(examAttempts.id, attemptIds));
  }

  await db
    .update(exams)
    .set({ resultPublished: publish, updatedAt: new Date() })
    .where(eq(exams.id, examId));

  return { published: publish, updatedAttempts: attemptIds.length };
}
