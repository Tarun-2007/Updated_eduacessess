import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { exams, questions, options } from "@/db/schema";
import { eq, count, inArray } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const examId = parseInt(id);
  const qs = await db
    .select()
    .from(questions)
    .where(eq(questions.examId, examId))
    .orderBy(questions.sortOrder);
  const qIds = qs.map((q) => q.id);
  let opts: (typeof options.$inferSelect)[] = [];
  if (qIds.length) {
    opts = await db.select().from(options).where(inArray(options.questionId, qIds));
  }
  return Response.json({
    questions: qs.map((q) => ({
      ...q,
      options: opts.filter((o) => o.questionId === q.id),
    })),
  });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const examId = parseInt(id);
  try {
    const body = await req.json();
    const { questionText, marks, questionType, opts } = body;
    if (!questionText || !opts || !Array.isArray(opts) || opts.length < 2) {
      return Response.json({ error: "Question text and at least 2 options are required." }, { status: 400 });
    }
    const correctCount = opts.filter((o) => o.isCorrect).length;
    if (correctCount !== 1) {
      return Response.json({ error: "Exactly one option must be marked correct." }, { status: 400 });
    }
    const [exam] = await db.select().from(exams).where(eq(exams.id, examId)).limit(1);
    if (!exam) return Response.json({ error: "Exam not found." }, { status: 404 });

    const maxSortRes = await db
      .select({ c: count() })
      .from(questions)
      .where(eq(questions.examId, examId));
    const sortOrder = Number(maxSortRes[0].c) + 1;

    const inserted = await db
      .insert(questions)
      .values({
        examId,
        questionText,
        marks: Number(marks) || 1,
        questionType: questionType || "MCQ",
        sortOrder,
      })
      .returning();
    const qid = inserted[0].id;

    for (let i = 0; i < opts.length; i++) {
      const o = opts[i];
      await db.insert(options).values({
        questionId: qid,
        optionLabel: o.optionLabel || String.fromCharCode(65 + i),
        optionText: o.optionText,
        isCorrect: !!o.isCorrect,
      });
    }

    // Update exam totalQuestions and maxMarks
    const qs = await db
      .select({ marks: questions.marks })
      .from(questions)
      .where(eq(questions.examId, examId));
    const totalQ = qs.length;
    const totalM = qs.reduce((acc, q) => acc + Number(q.marks), 0);
    await db
      .update(exams)
      .set({ totalQuestions: totalQ, maxMarks: totalM, updatedAt: new Date() })
      .where(eq(exams.id, examId));

    return Response.json({ question: inserted[0] });
  } catch (e: any) {
    return Response.json({ error: e.message || "Failed to add question." }, { status: 500 });
  }
}
