import {
  pgTable,
  serial,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  doublePrecision,
  uniqueIndex,
  foreignKey,
  jsonb,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ======================= USERS =======================
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  role: varchar("role", { length: 20 }).notNull().default("STUDENT"), // ADMIN | STUDENT
  status: varchar("status", { length: 20 }).notNull().default("ACTIVE"), // ACTIVE | BLOCKED | DEACTIVATED
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ======================= EXAMS =======================
export const exams = pgTable("exams", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  instructions: text("instructions"),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  durationMinutes: integer("duration_minutes").notNull(),
  maxMarks: doublePrecision("max_marks").notNull().default(0),
  passMarks: doublePrecision("pass_marks").notNull().default(40),
  totalQuestions: integer("total_questions").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  isCancelled: boolean("is_cancelled").notNull().default(false),
  resultPublished: boolean("result_published").notNull().default(false),
  negativeMarking: boolean("negative_marking").notNull().default(false),
  negativeMarksPerWrong: doublePrecision("negative_marks_per_wrong").notNull().default(0),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ======================= QUESTIONS =======================
export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  examId: integer("exam_id").notNull().references(() => exams.id, { onDelete: "cascade" }),
  questionText: text("question_text").notNull(),
  marks: doublePrecision("marks").notNull().default(1),
  questionType: varchar("question_type", { length: 20 }).notNull().default("MCQ"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ======================= OPTIONS =======================
export const options = pgTable("options", {
  id: serial("id").primaryKey(),
  questionId: integer("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  optionLabel: varchar("option_label", { length: 10 }).notNull(), // A, B, C, D
  optionText: text("option_text").notNull(),
  isCorrect: boolean("is_correct").notNull().default(false),
});

// ======================= EXAM ATTEMPTS =======================
export const examAttempts = pgTable("exam_attempts", {
  id: serial("id").primaryKey(),
  examId: integer("exam_id").notNull().references(() => exams.id, { onDelete: "cascade" }),
  studentId: integer("student_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  startTime: timestamp("start_time").notNull().defaultNow(),
  deadline: timestamp("deadline").notNull(),
  endTime: timestamp("end_time"),
  status: varchar("status", { length: 30 }).notNull().default("IN_PROGRESS"),
  // IN_PROGRESS | SUBMITTED | AUTO_SUBMITTED | EVALUATED | RESULT_PUBLISHED | EXPIRED | CANCELLED
  submissionType: varchar("submission_type", { length: 30 }), // MANUAL | AUTO_TIMER | AUTO_FULLSCREEN | AUTO_SCHEDULE_END
  fullscreenExits: integer("fullscreen_exits").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => {
  return {
    uniqueAttempt: uniqueIndex("uniq_attempt_exam_student").on(table.examId, table.studentId),
  };
});

// ======================= SUBMITTED ANSWERS =======================
export const submittedAnswers = pgTable("submitted_answers", {
  id: serial("id").primaryKey(),
  attemptId: integer("attempt_id").notNull().references(() => examAttempts.id, { onDelete: "cascade" }),
  questionId: integer("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  selectedOptionId: integer("selected_option_id").references(() => options.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => {
  return {
    uniqAnswer: uniqueIndex("uniq_answer_attempt_question").on(table.attemptId, table.questionId),
  };
});

// ======================= EVALUATIONS =======================
export const evaluations = pgTable("evaluations", {
  id: serial("id").primaryKey(),
  attemptId: integer("attempt_id").notNull().unique().references(() => examAttempts.id, { onDelete: "cascade" }),
  totalMarks: doublePrecision("total_marks").notNull().default(0),
  maxMarks: doublePrecision("max_marks").notNull().default(0),
  percentage: doublePrecision("percentage").notNull().default(0),
  isPassed: boolean("is_passed").notNull().default(false),
  correctCount: integer("correct_count").notNull().default(0),
  wrongCount: integer("wrong_count").notNull().default(0),
  unansweredCount: integer("unanswered_count").notNull().default(0),
  details: jsonb("details"),
  evaluatedAt: timestamp("evaluated_at").notNull().defaultNow(),
  updatedBy: integer("updated_by").references(() => users.id),
  auditLog: jsonb("audit_log").notNull().default("[]"),
}, (table) => {
  return {
    uniqEval: uniqueIndex("uniq_eval_attempt").on(table.attemptId),
  };
});
