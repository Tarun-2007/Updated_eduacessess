import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { questions, options, exams } from "@/db/schema";
import { eq, and, inArray } from "drizzle-orm";

export const dynamic = "force-dynamic";

async function recalcExamTotals(examId: number) {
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
}

export async function PATCH(req: Request, { params }: { params: Promise<{ qid: string }> }) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;
  const { qid } = await params;
  const questionId = parseInt(qid);
  try {
    const body = await req.json();
    const [q] = await db.select().from(questions).where(eq(questions.id, questionId)).limit(1);
    if (!q) return Response.json({ error: "Question not found." }, { status: 404 });

    const updates: any = { };
    if (body.questionText !== undefined) updates.questionText = body.questionText;
    if (body.marks !== undefined) updates.marks = Number(body.marks);
    if (body.sortOrder !== undefined) updates.sortOrder = Number(body.sortOrder);
    if (Object.keys(updates).length) {
      await db.update(questions).set(updates).where(eq(questions.id, questionId));
    }

    // Replace options if provided
    if (body.options && Array.isArray(body.options)) {
      if (body.options.filter((o: any) => o.isCorrect).length !== 1) {
        return Response.json({ error: "Exactly one option must be marked correct." }, { status: 400 });
      }
      // Delete existing options, insert new ones
      await db.delete(options).where(eq(options.questionId, questionId));
      for (let i = 0; i < body.options.length; i++) {
        const o = body.options[i];
        await db.insert(options).values({
          questionId,
          optionLabel: o.optionLabel || String.fromCharCode(65 + i),
          optionText: o.optionText,
          isCorrect: !!o.isCorrect,
        });
      }
    }
    await recalcExamTotals(q.examId);
    return Response.json({ ok: true });
  } catch (e: any) {
    return Response.json({ error: e.message || "Update failed." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ qid: string }> }) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;
  const { qid } = await params;
  const questionId = parseInt(qid);
  const [q] = await db.select().from(questions).where(eq(questions.id, questionId)).limit(1);
  if (!q) return Response.json({ error: "Question not found." }, { status: 404 });
  await db.delete(options).where(eq(options.questionId, questionId));
  await db.delete(questions).where(eq(questions.id, questionId));
  await recalcExamTotals(q.examId);
  return Response.json({ ok: true });
}
