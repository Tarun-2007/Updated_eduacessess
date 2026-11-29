import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { exams, questions, options } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const examId = parseInt(id);
  const [e] = await db.select().from(exams).where(eq(exams.id, examId)).limit(1);
  if (!e) return Response.json({ error: "Exam not found." }, { status: 404 });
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
  let opts: (typeof options.$inferSelect)[] = [];
  if (qIds.length) {
    const { inArray } = await import("drizzle-orm");
    opts = await db.select().from(options).where(inArray(options.questionId, qIds));
  }
  const questionsWithOpts = qs.map((q) => ({
    ...q,
    options: opts.filter((o) => o.questionId === q.id).map((o) => ({
      id: o.id,
      optionLabel: o.optionLabel,
      optionText: o.optionText,
      isCorrect: o.isCorrect,
    })),
  }));
  return Response.json({ exam: e, questions: questionsWithOpts });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const examId = parseInt(id);
  try {
    const body = await req.json();
    const [existing] = await db.select().from(exams).where(eq(exams.id, examId)).limit(1);
    if (!existing) return Response.json({ error: "Exam not found." }, { status: 404 });

    const updates: any = { updatedAt: new Date() };
    for (const field of [
      "title",
      "description",
      "instructions",
      "durationMinutes",
      "maxMarks",
      "isActive",
      "isCancelled",
      "resultPublished",
      "negativeMarking",
      "negativeMarksPerWrong",
    ]) {
      if (body[field] !== undefined) updates[field] = body[field];
    }
    if (body.passMarks !== undefined) {
      const passingPercentage = Number(body.passMarks);
      if (body.passMarks === "" || !Number.isFinite(passingPercentage) || passingPercentage < 0 || passingPercentage > 100) {
        return Response.json({ error: "Passing percentage must be between 0 and 100." }, { status: 400 });
      }
      updates.passMarks = passingPercentage;
    }
    if (body.startTime) {
      const st = new Date(body.startTime);
      if (isNaN(st.getTime())) return Response.json({ error: "Invalid start time" }, { status: 400 });
      updates.startTime = st;
    }
    if (body.endTime) {
      const et = new Date(body.endTime);
      if (isNaN(et.getTime())) return Response.json({ error: "Invalid end time" }, { status: 400 });
      updates.endTime = et;
    }
    if (updates.startTime || updates.endTime) {
      const finalStart = updates.startTime || existing.startTime;
      const finalEnd = updates.endTime || existing.endTime;
      if (finalEnd <= finalStart) {
        return Response.json({ error: "End must be after start." }, { status: 400 });
      }
    }
    const updated = await db
      .update(exams)
      .set(updates)
      .where(eq(exams.id, examId))
      .returning();
    return Response.json({ exam: updated[0] });
  } catch (e: any) {
    return Response.json({ error: e.message || "Update failed." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const examId = parseInt(id);
  await db.delete(exams).where(eq(exams.id, examId));
  return Response.json({ ok: true });
}
