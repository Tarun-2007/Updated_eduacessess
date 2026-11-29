"use client";

import { useEffect, useState } from "react";
import StatusBadge from "@/components/StatusBadge";
import { formatDateTime } from "@/lib/exam-status";

interface SubRow {
  id: number;
  examId: number;
  examTitle: string;
  studentEmail: string;
  studentFirstName: string;
  studentLastName: string;
  startTime: string;
  deadline: string;
  endTime: string | null;
  status: string;
  submissionType: string | null;
  fullscreenExits: number;
}

export default function SubmissionsPage() {
  const [rows, setRows] = useState<SubRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");

  const load = async () => {
    setLoading(true);
    const p = new URLSearchParams();
    if (filterStatus) p.set("status", filterStatus);
    if (search) p.set("search", search);
    const res = await fetch(`/api/admin/submissions?${p.toString()}`, { credentials: "include" });
    const d = await res.json();
    setRows(d.submissions || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Submissions</h1>
      <div className="card grid gap-3 md:grid-cols-3">
        <input className="input" placeholder="Search exam or student..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="AUTO_SUBMITTED">Auto submitted</option>
          <option value="EVALUATED">Evaluated</option>
          <option value="RESULT_PUBLISHED">Result published</option>
        </select>
        <button onClick={load} className="btn-secondary">Apply</button>
      </div>
      {loading ? <p>Loading...</p> : rows.length === 0 ? (
        <div className="card text-center py-12 text-slate-500">No submissions found.</div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th><th>Exam</th><th>Student</th><th>Start</th><th>Deadline</th><th>End</th><th>Status</th><th>Type</th><th>Fullscreen exits</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="font-mono text-xs">{r.id}</td>
                  <td className="font-medium">{r.examTitle}</td>
                  <td className="text-xs">{r.studentFirstName} {r.studentLastName} &lt;{r.studentEmail}&gt;</td>
                  <td className="text-xs">{formatDateTime(r.startTime)}</td>
                  <td className="text-xs">{formatDateTime(r.deadline)}</td>
                  <td className="text-xs">{r.endTime ? formatDateTime(r.endTime) : "—"}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td><StatusBadge status={r.submissionType} /></td>
                  <td>{r.fullscreenExits}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
