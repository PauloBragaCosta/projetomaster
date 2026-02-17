import {
    pgTable,
    uuid,
    varchar,
    text,
    timestamp,
    date,
    boolean,
    pgEnum,
} from "drizzle-orm/pg-core";

// ============================================
// Lab Database Schema (placeholder)
// O usuário vai substituir isso pelo schema real.
// Estas tabelas servem como exemplo de estrutura.
// ============================================

export const examStatusEnum = pgEnum("exam_status", [
    "pending",
    "in_progress",
    "completed",
    "cancelled",
]);

export const genderEnum = pgEnum("gender", ["M", "F", "other"]);

// ============================================
// Table: patients (placeholder)
// ============================================

export const patients = pgTable("patients", {
    id: uuid("id").defaultRandom().primaryKey(),
    fullName: varchar("full_name", { length: 255 }).notNull(),
    cpf: varchar("cpf", { length: 14 }).unique(),
    dateOfBirth: date("date_of_birth"),
    gender: genderEnum("gender"),
    phone: varchar("phone", { length: 20 }),
    email: varchar("email", { length: 255 }),
    address: text("address"),
    createdBy: varchar("created_by", { length: 255 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ============================================
// Table: exams (placeholder)
// ============================================

export const exams = pgTable("exams", {
    id: uuid("id").defaultRandom().primaryKey(),
    patientId: uuid("patient_id")
        .references(() => patients.id)
        .notNull(),
    examType: varchar("exam_type", { length: 100 }),
    status: examStatusEnum("status").default("pending").notNull(),
    requestedBy: varchar("requested_by", { length: 255 }),
    performedBy: varchar("performed_by", { length: 255 }),
    requestedAt: timestamp("requested_at").defaultNow().notNull(),
    performedAt: timestamp("performed_at"),
    notes: text("notes"),
});

// ============================================
// Table: exam_results (placeholder)
// ============================================

export const examResults = pgTable("exam_results", {
    id: uuid("id").defaultRandom().primaryKey(),
    examId: uuid("exam_id")
        .references(() => exams.id, { onDelete: "cascade" })
        .notNull(),
    parameter: varchar("parameter", { length: 100 }),
    value: varchar("value", { length: 255 }),
    unit: varchar("unit", { length: 50 }),
    referenceRange: varchar("reference_range", { length: 100 }),
    isAbnormal: boolean("is_abnormal").default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ============================================
// Type exports
// ============================================

export type Patient = typeof patients.$inferSelect;
export type NewPatient = typeof patients.$inferInsert;
export type Exam = typeof exams.$inferSelect;
export type NewExam = typeof exams.$inferInsert;
export type ExamResult = typeof examResults.$inferSelect;
export type NewExamResult = typeof examResults.$inferInsert;
