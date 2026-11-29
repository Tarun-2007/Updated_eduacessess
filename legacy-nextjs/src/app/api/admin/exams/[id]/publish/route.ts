import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { exams, examAttempts, evaluations } from "@/db/schema";
import { eq, inArray } from "drizzle-orm";
import { evaluateAttempt, publishResultForExam } from "@/lib/evaluation";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const examId = parseInt(id);
  try {
    const body = await req.json().catch(() => ({}));
    const publish = body.publish !== false;

    // Ensure all submitted/auto_submitted attempts for this exam have been evaluated
    const attemptsToEval = await db
      .select({ id: examAttempts.id })
      .from(examAttempts)
      .where(
        eq(examAttempts.examId, examId)
      );
    for (const a of attemptsToEval) {
      // Only evaluate terminal non-in-progress attempts
      const [full] = await db.select().from(examAttempts).where(eq(examAttempts.id, a.id)).limit(1);
      if (["SUBMITTED", "AUTO_SUBMITTED", "EVALUATED"].includes(full.status)) {
        await evaluateAttempt(a.id, auth.user.id);
      }
    }
    const result = await publishResultForExam(examId, auth.user.id, publish);
    return Response.json({ ok: true, ...result });
  } catch (e: any) {
    return Response.json({ error: e.message || "Failed to publish." }, { status: 500 });
  }
}
