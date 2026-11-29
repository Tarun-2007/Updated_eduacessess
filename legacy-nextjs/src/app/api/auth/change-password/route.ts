import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { verifyPassword, hashPassword } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth instanceof Response) return auth;
  const { user } = auth;

  try {
    const { currentPassword, newPassword } = await req.json();
    if (!currentPassword || !newPassword) {
      return Response.json({ error: "Current and new password are required." }, { status: 400 });
    }
    if (String(newPassword).length < 6) {
      return Response.json({ error: "New password must be at least 6 characters." }, { status: 400 });
    }
    const [dbUser] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
    const ok = await verifyPassword(currentPassword, dbUser.passwordHash);
    if (!ok) return Response.json({ error: "Current password is incorrect." }, { status: 400 });
    const hash = await hashPassword(newPassword);
    await db.update(users).set({ passwordHash: hash, updatedAt: new Date() }).where(eq(users.id, user.id));
    return Response.json({ ok: true });
  } catch (e: any) {
    return Response.json({ error: e.message || "Could not change password." }, { status: 500 });
  }
}
