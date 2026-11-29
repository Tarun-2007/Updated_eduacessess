"use client";

const COLORS: Record<string, string> = {
  UPCOMING: "bg-slate-100 text-slate-700",
  AVAILABLE: "bg-emerald-50 text-emerald-700",
  IN_PROGRESS: "bg-amber-50 text-amber-700",
  SUBMITTED: "bg-blue-50 text-blue-700",
  AUTO_SUBMITTED: "bg-orange-50 text-orange-700",
  EVALUATED: "bg-indigo-50 text-indigo-700",
  RESULT_PUBLISHED: "bg-emerald-50 text-emerald-700",
  EXPIRED: "bg-rose-50 text-rose-700",
  CANCELLED: "bg-slate-200 text-slate-700",
  ACTIVE: "bg-emerald-50 text-emerald-700",
  BLOCKED: "bg-rose-50 text-rose-700",
  DEACTIVATED: "bg-slate-200 text-slate-700",
  ADMIN: "bg-indigo-50 text-indigo-700",
  STUDENT: "bg-sky-50 text-sky-700",
  MANUAL: "bg-blue-50 text-blue-700",
  AUTO_TIMER: "bg-orange-50 text-orange-700",
  AUTO_FULLSCREEN: "bg-rose-50 text-rose-700",
  AUTO_SCHEDULE_END: "bg-rose-50 text-rose-700",
};

export default function StatusBadge({ status }: { status: string | null | undefined }) {
  if (!status) return null;
  const cls = COLORS[status] || "bg-slate-100 text-slate-700";
  return <span className={`badge ${cls}`}>{status.replace(/_/g, " ")}</span>;
}
