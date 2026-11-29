import { requireAuth, hashPassword } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const userId = parseInt(id);
  try {
    const body = await req.json();
    const { newPassword } = body;
    if (!newPassword || String(newPassword).length < 6) {
      return Response.json({ error: "New password must be at least 6 characters." }, { status: 400 });
    }
    const [target] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!target) return Response.json({ error: "User not found." }, { status: 404 });
    const hash = await hashPassword(newPassword);
    await db.update(users).set({ passwordHash: hash, updatedAt: new Date() }).where(eq(users.id, userId));
    return Response.json({ ok: true });
  } catch (e: any) {
    return Response.json({ error: e.message || "Reset failed." }, { status: 500 });
  }
}
