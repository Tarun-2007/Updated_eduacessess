export const EXAM_STATUSES = {
  UPCOMING: "UPCOMING",
  AVAILABLE: "AVAILABLE",
  IN_PROGRESS: "IN_PROGRESS",
  EXPIRED: "EXPIRED",
  CANCELLED: "CANCELLED",
} as const;

export const ATTEMPT_STATUSES = {
  IN_PROGRESS: "IN_PROGRESS",
  SUBMITTED: "SUBMITTED",
  AUTO_SUBMITTED: "AUTO_SUBMITTED",
  EVALUATED: "EVALUATED",
  RESULT_PUBLISHED: "RESULT_PUBLISHED",
  EXPIRED: "EXPIRED",
  CANCELLED: "CANCELLED",
} as const;

export function computeExamStatus(exam: {
  startTime: Date;
  endTime: Date;
  isActive: boolean;
  isCancelled: boolean;
}): keyof typeof EXAM_STATUSES {
  const now = new Date();
  if (exam.isCancelled) return "CANCELLED";
  if (!exam.isActive) {
    // inactive exams that are past end are expired, otherwise upcoming if scheduled
    if (now < exam.startTime) return "UPCOMING";
    return "EXPIRED";
  }
  if (now < exam.startTime) return "UPCOMING";
  if (now >= exam.startTime && now <= exam.endTime) return "AVAILABLE";
  return "EXPIRED";
}

export function canStudentStartExam(exam: {
  startTime: Date;
  endTime: Date;
  isActive: boolean;
  isCancelled: boolean;
  durationMinutes: number;
}, attempt?: { status: string; endTime: Date | null } | null): {
  allowed: boolean;
  reason?: string;
} {
  if (exam.isCancelled) return { allowed: false, reason: "This exam has been cancelled." };
  if (!exam.isActive) return { allowed: false, reason: "This exam is not active." };

  const now = new Date();
  if (now < exam.startTime) return { allowed: false, reason: "This exam has not started yet." };
  if (now > exam.endTime) return { allowed: false, reason: "This exam has already ended." };

  // If there's a past attempt
  if (attempt) {
    const terminal = ["SUBMITTED", "AUTO_SUBMITTED", "EVALUATED", "RESULT_PUBLISHED"];
    if (terminal.includes(attempt.status)) {
      return { allowed: false, reason: "You have already submitted this exam." };
    }
  }

  return { allowed: true };
}

export function computeAttemptDeadline(exam: { startTime: Date; endTime: Date; durationMinutes: number }, attemptStart: Date): Date {
  // Deadline is earlier of (start + duration) and exam.endTime
  const durationDeadline = new Date(attemptStart.getTime() + exam.durationMinutes * 60 * 1000);
  const scheduledEnd = new Date(exam.endTime);
  return durationDeadline < scheduledEnd ? durationDeadline : scheduledEnd;
}

export function formatDuration(ms: number): string {
  if (ms < 0) ms = 0;
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function formatDateTime(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
