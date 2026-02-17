import {
    pgTable,
    uuid,
    varchar,
    text,
    timestamp,
    pgEnum,
} from "drizzle-orm/pg-core";

// ============================================
// Enums
// ============================================

export const labStatusEnum = pgEnum("lab_status", [
    "active",
    "inactive",
    "suspended",
]);

export const dbProviderEnum = pgEnum("db_provider", ["supabase", "manual"]);

export const dbConnectionStatusEnum = pgEnum("db_connection_status", [
    "active",
    "provisioning",
    "error",
]);

export const labUserRoleEnum = pgEnum("lab_user_role", [
    "lab_manager",
    "lab_technician",
]);

export const labUserStatusEnum = pgEnum("lab_user_status", [
    "active",
    "pending",
    "removed",
]);

// ============================================
// Table: laboratories
// ============================================

export const laboratories = pgTable("laboratories", {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 100 }).unique().notNull(),
    address: text("address"),
    phone: varchar("phone", { length: 20 }),
    email: varchar("email", { length: 255 }),
    cnpj: varchar("cnpj", { length: 18 }),
    logoUrl: text("logo_url"),
    status: labStatusEnum("status").default("active").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ============================================
// Table: db_connections
// ============================================

export const dbConnections = pgTable("db_connections", {
    id: uuid("id").defaultRandom().primaryKey(),
    labId: uuid("lab_id")
        .references(() => laboratories.id, { onDelete: "cascade" })
        .notNull(),
    provider: dbProviderEnum("provider").notNull(),
    connectionString: text("connection_string").notNull(),
    poolerUrl: text("pooler_url"),
    supabaseProjectId: varchar("supabase_project_id", { length: 100 }),
    supabaseProjectRef: varchar("supabase_project_ref", { length: 100 }),
    status: dbConnectionStatusEnum("status").default("provisioning").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ============================================
// Table: lab_users (link Stack-Auth user <-> lab)
// ============================================

export const labUsers = pgTable("lab_users", {
    id: uuid("id").defaultRandom().primaryKey(),
    stackAuthUserId: varchar("stack_auth_user_id", { length: 255 }).notNull(),
    labId: uuid("lab_id")
        .references(() => laboratories.id, { onDelete: "cascade" })
        .notNull(),
    role: labUserRoleEnum("role").notNull(),
    invitedBy: varchar("invited_by", { length: 255 }),
    invitedAt: timestamp("invited_at").defaultNow().notNull(),
    acceptedAt: timestamp("accepted_at"),
    status: labUserStatusEnum("status").default("pending").notNull(),
});

// ============================================
// Type exports
// ============================================

export type Laboratory = typeof laboratories.$inferSelect;
export type NewLaboratory = typeof laboratories.$inferInsert;
export type DbConnection = typeof dbConnections.$inferSelect;
export type NewDbConnection = typeof dbConnections.$inferInsert;
export type LabUser = typeof labUsers.$inferSelect;
export type NewLabUser = typeof labUsers.$inferInsert;
