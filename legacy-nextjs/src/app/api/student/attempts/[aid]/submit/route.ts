import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { examAttempts } from "@/db/schema";
import { eq } from "drizzle-orm";
import { evaluateAttempt } from "@/lib/evaluation";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ aid: string }> }) {
  const auth = await requireAuth(["STUDENT"]);
  if (auth instanceof Response) return auth;
  const studentId = auth.user.id;
  const { aid } = await params;
  const attemptId = parseInt(aid);

  try {
    const body = await req.json().catch(() => ({}));
    const submissionType = body.submissionType || "MANUAL"; // MANUAL | AUTO_TIMER | AUTO_FULLSCREEN
    const validTypes = ["MANUAL", "AUTO_TIMER", "AUTO_FULLSCREEN", "AUTO_SCHEDULE_END"];
    if (!validTypes.includes(submissionType)) {
      return Response.json({ error: "Invalid submission type." }, { status: 400 });
    }

    const [attempt] = await db
      .select()
      .from(examAttempts)
      .where(eq(examAttempts.id, attemptId))
      .limit(1);
    if (!attempt) return Response.json({ error: "Attempt not found." }, { status: 404 });
    if (attempt.studentId !== studentId) return Response.json({ error: "Forbidden." }, { status: 403 });

    // Idempotency: if already submitted, return success (no duplicate work)
    const terminal = ["SUBMITTED", "AUTO_SUBMITTED", "EVALUATED", "RESULT_PUBLISHED"];
    if (terminal.includes(attempt.status)) {
      return Response.json({ ok: true, alreadySubmitted: true, status: attempt.status });
    }

    const now = new Date();
    let finalSubmissionType = submissionType;
    if (now >= new Date(attempt.deadline)) {
      finalSubmissionType = "AUTO_TIMER";
    }

    // If fullscreen exit submission, increment counter (the frontend reports it via fullscreenExits param)
    const fullscreenExits = attempt.fullscreenExits + (submissionType === "AUTO_FULLSCREEN" ? 1 : 0);

    await db
      .update(examAttempts)
      .set({
        status: "SUBMITTED",
        submissionType: finalSubmissionType,
        endTime: now,
        fullscreenExits,
        updatedAt: new Date(),
      })
      .where(eq(examAttempts.id, attemptId));

    // Evaluate
    const result = await evaluateAttempt(attemptId, studentId);

    return Response.json({ ok: true, result, submissionType: finalSubmissionType });
  } catch (e: any) {
    return Response.json({ error: e.message || "Submission failed." }, { status: 500 });
  }
}
