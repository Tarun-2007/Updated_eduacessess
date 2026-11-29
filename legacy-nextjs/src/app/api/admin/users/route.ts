import { requireAuth, hashPassword } from "@/lib/auth";
import { db } from "@/db";
import { users, examAttempts, evaluations, exams } from "@/db/schema";
import { eq, like, or, and, count, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || "";
  const role = searchParams.get("role") || "";
  const status = searchParams.get("status") || "";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const pageSize = 20;
  const offset = (page - 1) * pageSize;

  const conditions: any[] = [];
  if (search) {
    conditions.push(
      or(
        like(users.email, `%${search}%`),
        like(users.firstName, `%${search}%`),
        like(users.lastName, `%${search}%`)
      )
    );
  }
  if (role) conditions.push(eq(users.role, role));
  if (status) conditions.push(eq(users.status, status));

  const where = conditions.length ? and(...conditions) : undefined;

  const rows = await db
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
    .where(where)
    .orderBy(users.createdAt)
    .limit(pageSize)
    .offset(offset);

  const totalRes = await db.select({ c: count() }).from(users).where(where);
  const total = Number(totalRes[0].c);

  return Response.json({ users: rows, total, page, pageSize });
}

export async function POST(req: Request) {
  const auth = await requireAuth(["ADMIN"]);
  if (auth instanceof Response) return auth;

  try {
    const body = await req.json();
    const { email, password, firstName, lastName, role, status } = body;
    if (!email || !password || !firstName || !lastName) {
      return Response.json({ error: "Email, password, first name, last name required." }, { status: 400 });
    }
    if (!["ADMIN", "STUDENT"].includes(role)) {
      return Response.json({ error: "Role must be ADMIN or STUDENT." }, { status: 400 });
    }
    const cleanEmail = String(email).toLowerCase().trim();
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, cleanEmail))
      .limit(1);
    if (existing[0]) return Response.json({ error: "Email already exists." }, { status: 409 });

    // Safeguard: don't allow creating additional admins beyond 3 if not necessary? No requirement, but prevent last-active-admin deletion elsewhere.
    const hash = await hashPassword(password);
    const inserted = await db
      .insert(users)
      .values({
        email: cleanEmail,
        passwordHash: hash,
        firstName,
        lastName,
        role,
        status: status || "ACTIVE",
      })
      .returning({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        role: users.role,
        status: users.status,
        createdAt: users.createdAt,
      });
    return Response.json({ user: inserted[0] });
  } catch (e: any) {
    return Response.json({ error: e.message || "Failed to create user." }, { status: 500 });
  }
}
