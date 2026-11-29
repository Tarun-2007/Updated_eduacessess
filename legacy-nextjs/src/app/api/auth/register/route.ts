import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword, signToken, setAuthCookie, requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { email, password, firstName, lastName, role } = await req.json();
    if (!email || !password || !firstName || !lastName) {
      return Response.json({ error: "All fields are required." }, { status: 400 });
    }
    if (role !== undefined && role !== "STUDENT" && role !== "ADMIN") {
      return Response.json({ error: "Invalid account type." }, { status: 400 });
    }
    const accountRole = role === "ADMIN" ? "ADMIN" : "STUDENT";
    if (accountRole === "ADMIN") {
      const auth = await requireAuth(["ADMIN"]);
      if (auth instanceof Response) return auth;
    }
    if (String(password).length < 6) {
      return Response.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }
    const cleanEmail = String(email).toLowerCase().trim();
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, cleanEmail))
      .limit(1);
    if (existing[0]) {
      return Response.json({ error: "An account with that email already exists." }, { status: 409 });
    }
    const hash = await hashPassword(password);
    const inserted = await db
      .insert(users)
      .values({
        email: cleanEmail,
        passwordHash: hash,
        firstName,
        lastName,
        role: accountRole,
        status: "ACTIVE",
      })
      .returning({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        role: users.role,
        status: users.status,
      });
    const user = inserted[0] as {
      id: number; email: string; firstName: string; lastName: string;
      role: "ADMIN" | "STUDENT"; status: "ACTIVE" | "BLOCKED" | "DEACTIVATED";
    };
    if (accountRole === "STUDENT") {
      const token = await signToken(user);
      await setAuthCookie(token);
    }
    return Response.json({ user });
  } catch (e: any) {
    return Response.json({ error: e.message || "Registration failed." }, { status: 500 });
  }
}
