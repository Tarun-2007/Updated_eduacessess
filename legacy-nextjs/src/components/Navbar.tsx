"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { fetchMe, logout, type User } from "@/lib/client-api";

function classNames(...c: (string | false | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export default function Navbar() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    fetchMe().then((u) => {
      setUser(u);
      setLoading(false);
    });
  }, [pathname]);

  if (loading) return null;
  if (!user) {
    // Unauthenticated page: show simple brand
    if (pathname === "/login" || pathname === "/register" || pathname === "/") return null;
    return null;
  }

  const studentLinks = [
    { href: "/student/dashboard", label: "Dashboard" },
    { href: "/student/exams", label: "Exams" },
    { href: "/student/history", label: "History & Results" },
    { href: "/student/profile", label: "Profile" },
  ];
  const adminLinks = [
    { href: "/admin/dashboard", label: "Dashboard" },
    { href: "/admin/users", label: "Users" },
    { href: "/admin/exams", label: "Exams" },
    { href: "/admin/submissions", label: "Submissions" },
    { href: "/admin/evaluations", label: "Evaluations" },
    { href: "/admin/profile", label: "Profile" },
  ];
  const links = user.role === "ADMIN" ? adminLinks : studentLinks;

  async function handleLogout() {
    await logout();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">
        <div className="flex items-center gap-6">
          <Link href={user.role === "ADMIN" ? "/admin/dashboard" : "/student/dashboard"} className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold">E</div>
            <div>
              <div className="text-sm font-semibold text-slate-900 leading-none">EduAssess Global</div>
              <div className="text-[11px] uppercase tracking-wider text-slate-500 leading-none mt-0.5">{user.role === "ADMIN" ? "Admin Portal" : "Student Portal"}</div>
            </div>
          </Link>
          <nav className="hidden md:flex items-center gap-1">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={classNames(
                  "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  pathname?.startsWith(l.href)
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:block text-right">
            <div className="text-sm font-medium text-slate-900 leading-none">{user.firstName} {user.lastName}</div>
            <div className="text-[11px] text-slate-500 leading-none mt-0.5">{user.email}</div>
          </div>
          <button
            onClick={handleLogout}
            className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Logout
          </button>
        </div>
      </div>
      <div className="md:hidden border-t border-slate-100 px-6 py-2 flex gap-1 overflow-x-auto">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={classNames(
              "whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium",
              pathname?.startsWith(l.href) ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"
            )}
          >
            {l.label}
          </Link>
        ))}
      </div>
    </header>
  );
}
