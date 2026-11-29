import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { exams, questions, examAttempts } from "@/db/schema";
import { eq, count, desc, like, and, or } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || "";
  const status = searchParams.get("status") || "";

  const conditions: any[] = [];
  if (search) conditions.push(like(exams.title, `%${search}%`));
  // We don't filter status here, let frontend do it with computed status.

  const rows = await db
    .select({
      id: exams.id,
      title: exams.title,
      description: exams.description,
      startTime: exams.startTime,
      endTime: exams.endTime,
      durationMinutes: exams.durationMinutes,
      maxMarks: exams.maxMarks,
      passMarks: exams.passMarks,
      totalQuestions: exams.totalQuestions,
      isActive: exams.isActive,
      isCancelled: exams.isCancelled,
      resultPublished: exams.resultPublished,
      negativeMarking: exams.negativeMarking,
      negativeMarksPerWrong: exams.negativeMarksPerWrong,
      createdAt: exams.createdAt,
    })
    .from(exams)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(exams.createdAt));

  // Count attempts per exam
  const enriched = await Promise.all(
    rows.map(async (e) => {
      const total = await db
        .select({ c: count() })
        .from(examAttempts)
        .where(eq(examAttempts.examId, e.id));
      const submitted = await db
        .select({ c: count() })
        .from(examAttempts)
        .where(
          and(
            eq(examAttempts.examId, e.id),
            or(eq(examAttempts.status, "SUBMITTED"), eq(examAttempts.status, "AUTO_SUBMITTED"), eq(examAttempts.status, "EVALUATED"), eq(examAttempts.status, "RESULT_PUBLISHED"))
          )
        );
      return { ...e, totalAttempts: Number(total[0].c), submittedAttempts: Number(submitted[0].c) };
    })
  );
  return Response.json({ exams: enriched });
}

export async function POST(req: Request) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;
  try {
    const body = await req.json();
    const {
      title,
      description,
      instructions,
      startTime,
      endTime,
      durationMinutes,
      maxMarks,
      passMarks,
      negativeMarking,
      negativeMarksPerWrong,
    } = body;
    if (!title || !startTime || !endTime || !durationMinutes) {
      return Response.json({ error: "Title, start/end time, duration are required." }, { status: 400 });
    }
    const st = new Date(startTime);
    const et = new Date(endTime);
    if (isNaN(st.getTime()) || isNaN(et.getTime())) {
      return Response.json({ error: "Invalid date/time." }, { status: 400 });
    }
    if (et <= st) return Response.json({ error: "End time must be after start time." }, { status: 400 });
    if (Number(durationMinutes) <= 0) return Response.json({ error: "Duration must be positive." }, { status: 400 });
    const passingPercentage = passMarks === undefined ? 40 : Number(passMarks);
    if (!Number.isFinite(passingPercentage) || passingPercentage < 0 || passingPercentage > 100) {
      return Response.json({ error: "Passing percentage must be between 0 and 100." }, { status: 400 });
    }

    const inserted = await db
      .insert(exams)
      .values({
        title,
        description: description || null,
        instructions: instructions || null,
        startTime: st,
        endTime: et,
        durationMinutes: Number(durationMinutes),
        maxMarks: Number(maxMarks) || 0,
        passMarks: passingPercentage,
        totalQuestions: 0,
        isActive: true,
        isCancelled: false,
        resultPublished: false,
        negativeMarking: !!negativeMarking,
        negativeMarksPerWrong: Number(negativeMarksPerWrong) || 0,
        createdBy: auth.user.id,
      })
      .returning();
    return Response.json({ exam: inserted[0] });
  } catch (e: any) {
    return Response.json({ error: e.message || "Failed to create exam." }, { status: 500 });
  }
}
