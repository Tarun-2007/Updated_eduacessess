import { requireAuth, hashPassword } from "@/lib/auth";
import { db } from "@/db";
import { users, examAttempts, evaluations, exams } from "@/db/schema";
import { eq, count, and, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

async function getLastActiveAdminCount(): Promise<number> {
  const res = await db
    .select({ c: count() })
    .from(users)
    .where(and(eq(users.role, "ADMIN"), eq(users.status, "ACTIVE")));
  return Number(res[0].c);
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const userId = parseInt(id);
  const [u] = await db
    .select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      role: users.role,
      status: users.status,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!u) return Response.json({ error: "User not found." }, { status: 404 });

  // Exam statistics for student
  let stats: any = null;
  if (u.role === "STUDENT") {
    const attempts = await db
      .select({
        id: examAttempts.id,
        status: examAttempts.status,
        examTitle: exams.title,
      })
      .from(examAttempts)
      .innerJoin(exams, eq(exams.id, examAttempts.examId))
      .where(eq(examAttempts.studentId, userId));
    const total = attempts.length;
    const completed = attempts.filter((a) => ["SUBMITTED", "AUTO_SUBMITTED", "EVALUATED", "RESULT_PUBLISHED"].includes(a.status)).length;
    const inProgress = attempts.filter((a) => a.status === "IN_PROGRESS").length;
    const published = attempts.filter((a) => a.status === "RESULT_PUBLISHED").length;
    stats = { total, completed, inProgress, published };
  }
  return Response.json({ user: u, stats });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const userId = parseInt(id);
  try {
    const body = await req.json();
    const [target] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!target) return Response.json({ error: "User not found." }, { status: 404 });

    const updates: any = { updatedAt: new Date() };
    if (body.firstName !== undefined) updates.firstName = String(body.firstName).trim().slice(0, 100);
    if (body.lastName !== undefined) updates.lastName = String(body.lastName).trim().slice(0, 100);
    if (body.email !== undefined) updates.email = String(body.email).toLowerCase().trim();
    if (body.role !== undefined) {
      if (!["ADMIN", "STUDENT"].includes(body.role)) {
        return Response.json({ error: "Invalid role." }, { status: 400 });
      }
      updates.role = body.role;
    }
    if (body.status !== undefined) {
      if (!["ACTIVE", "BLOCKED", "DEACTIVATED"].includes(body.status)) {
        return Response.json({ error: "Invalid status." }, { status: 400 });
      }
      // Safeguard: cannot deactivate/demote/block the last active admin
      if (target.role === "ADMIN" && target.status === "ACTIVE") {
        if (body.status !== "ACTIVE" || (body.role && body.role !== "ADMIN")) {
          const activeAdminCount = await getLastActiveAdminCount();
          if (activeAdminCount <= 1) {
            return Response.json(
              { error: "You cannot modify the last active administrator." },
              { status: 400 }
            );
          }
        }
      }
      updates.status = body.status;
    }
    const updated = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        role: users.role,
        status: users.status,
      });
    return Response.json({ user: updated[0] });
  } catch (e: any) {
    return Response.json({ error: e.message || "Update failed." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const userId = parseInt(id);

  // Self-delete not allowed
  if (userId === auth.user.id) {
    return Response.json({ error: "You cannot delete your own account while logged in." }, { status: 400 });
  }

  const [target] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!target) return Response.json({ error: "User not found." }, { status: 404 });
  if (target.role === "ADMIN") {
    const activeAdminCount = await getLastActiveAdminCount();
    if (target.status === "ACTIVE" && activeAdminCount <= 1) {
      return Response.json(
        { error: "Cannot delete the last active administrator." },
        { status: 400 }
      );
    }
  }
  await db.delete(users).where(eq(users.id, userId));
  return Response.json({ ok: true });
}
