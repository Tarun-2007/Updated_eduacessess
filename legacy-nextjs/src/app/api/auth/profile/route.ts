import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAuth();
  if (auth instanceof Response) return auth;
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
    .where(eq(users.id, auth.user.id))
    .limit(1);
  return Response.json({ user: u });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if (auth instanceof Response) return auth;
  try {
    const body = await req.json();
    const { firstName, lastName } = body;
    // students cannot change role, status, email
    const updates: any = { updatedAt: new Date() };
    if (firstName !== undefined) updates.firstName = String(firstName).trim().slice(0, 100);
    if (lastName !== undefined) updates.lastName = String(lastName).trim().slice(0, 100);

    // Admins can change their own name only via this endpoint (use admin user-apis for other changes)
    const updated = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, auth.user.id))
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
    return Response.json({ error: e.message || "Failed to update profile." }, { status: 500 });
  }
}
