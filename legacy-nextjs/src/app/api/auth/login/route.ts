import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { verifyPassword, signToken, setAuthCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { email, password, role } = await req.json();
    if (!email || !password) {
      return Response.json({ error: "Email and password are required." }, { status: 400 });
    }
    if (role !== undefined && role !== "ADMIN" && role !== "STUDENT") {
      return Response.json({ error: "Invalid account type." }, { status: 400 });
    }

    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase().trim()))
      .limit(1);
    const user = rows[0];
    if (!user) {
      return Response.json({ error: "Invalid credentials." }, { status: 401 });
    }

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      return Response.json({ error: "Invalid credentials." }, { status: 401 });
    }

    if (user.status === "BLOCKED" || user.status === "DEACTIVATED") {
      return Response.json({ error: "Your account is " + user.status.toLowerCase() + ". Please contact an administrator." }, { status: 403 });
    }

    if (role !== undefined && user.role !== role) {
      return Response.json({ error: "Invalid credentials for the selected account type." }, { status: 401 });
    }

    const token = await signToken({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role as "ADMIN" | "STUDENT",
      status: user.status as "ACTIVE" | "BLOCKED" | "DEACTIVATED",
    });
    await setAuthCookie(token);

    return Response.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        status: user.status,
      },
    });
  } catch (e: any) {
    return Response.json({ error: e.message || "Login failed." }, { status: 500 });
  }
}
