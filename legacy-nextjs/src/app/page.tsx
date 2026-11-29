import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifyToken, COOKIE_NAME } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    const u = await verifyToken(token);
    if (u) {
      redirect(u.role === "ADMIN" ? "/admin/dashboard" : "/student/dashboard");
    }
  }

  return (
    <main>
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
                EduAssess Global
              </p>
              <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
                Secure, scalable online examinations — anywhere.
              </h1>
              <p className="mt-6 max-w-xl text-lg text-slate-600">
                A distributed online examination and automated evaluation engine.
                Schedule MCQ-based exams, enforce time limits server-side, auto-submit
                on deadline or fullscreen exit, and publish results with confidence.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/login"
                  className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
                >
                  Sign in to continue
                </Link>
                <Link
                  href="/register"
                  className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Register as student
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap gap-6 text-xs text-slate-500">
                <div><strong className="text-slate-700">Admin demo:</strong> admin@eduassess.com / admin123</div>
                <div><strong className="text-slate-700">Student demo:</strong> student@eduassess.com / student123</div>
              </div>
            </div>
            <div className="rounded-2xl bg-white p-8 shadow-xl ring-1 ring-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Built for high-stakes exams</h2>
              <ul className="mt-4 space-y-3 text-sm text-slate-700">
                <li className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-indigo-600" /> Server-side deadlines and time enforcement</li>
                <li className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-indigo-600" /> Automatic submission on timer expiry</li>
                <li className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-indigo-600" /> Fullscreen mode with exit detection</li>
                <li className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-indigo-600" /> Instant MCQ auto-evaluation & pass/fail</li>
                <li className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-indigo-600" /> Role-based access for Admins and Students</li>
                <li className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-indigo-600" /> Audit logs for manual marks updates</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
