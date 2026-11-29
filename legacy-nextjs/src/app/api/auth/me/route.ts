import { getAuthUser } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await getAuthUser();
  if (!auth) return Response.json({ user: null }, { status: 401 });
  const full = await db.select().from(users).where(eq(users.id, auth.id)).limit(1);
  if (!full[0]) return Response.json({ user: null }, { status: 401 });
  const u = full[0];
  return Response.json({
    user: {
      id: u.id,
      email: u.email,
      firstName: u.firstName,
      lastName: u.lastName,
      role: u.role,
      status: u.status,
      createdAt: u.createdAt,
    },
  });
}
