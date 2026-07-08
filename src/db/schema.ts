import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// Users & Auth
// ---------------------------------------------------------------------------

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  passwordHash: text("password_hash").notNull(),
  role: varchar("role", { length: 20 }).notNull().default("member"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const refreshTokens = pgTable(
  "refresh_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    userAgent: varchar("user_agent", { length: 255 }),
    revoked: boolean("revoked").notNull().default(false),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("refresh_tokens_user_id_idx").on(table.userId)],
);

// ---------------------------------------------------------------------------
// Vault (demonstration password manager)
// ---------------------------------------------------------------------------

export const vaultFolders = pgTable(
  "vault_folders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 80 }).notNull(),
    color: varchar("color", { length: 20 }).notNull().default("#D4FF3F"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("vault_folders_user_id_idx").on(table.userId)],
);

export const vaultItems = pgTable(
  "vault_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    folderId: uuid("folder_id").references(() => vaultFolders.id, { onDelete: "set null" }),
    title: varchar("title", { length: 160 }).notNull(),
    username: varchar("username", { length: 160 }),
    url: varchar("url", { length: 500 }),
    notes: text("notes"),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    favorite: boolean("favorite").notNull().default(false),
    encryptedPassword: text("encrypted_password").notNull(),
    strengthScore: integer("strength_score").notNull().default(0),
    history: jsonb("history").$type<{ value: string; changedAt: string }[]>().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("vault_items_user_id_idx").on(table.userId)],
);

// ---------------------------------------------------------------------------
// Policy audits (CSV / TXT / JSON uploads)
// ---------------------------------------------------------------------------

export const auditRuns = pgTable(
  "audit_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    fileName: varchar("file_name", { length: 255 }),
    policy: varchar("policy", { length: 40 }).notNull().default("nist"),
    totalCount: integer("total_count").notNull().default(0),
    weakCount: integer("weak_count").notNull().default(0),
    reusedCount: integer("reused_count").notNull().default(0),
    compromisedCount: integer("compromised_count").notNull().default(0),
    avgScore: integer("avg_score").notNull().default(0),
    results: jsonb("results").$type<unknown>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("audit_runs_user_id_idx").on(table.userId)],
);

// ---------------------------------------------------------------------------
// Breach intelligence lookups
// ---------------------------------------------------------------------------

export const breachChecks = pgTable(
  "breach_checks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    queryType: varchar("query_type", { length: 20 }).notNull(),
    maskedQuery: varchar("masked_query", { length: 255 }).notNull(),
    pwnedCount: integer("pwned_count").notNull().default(0),
    breachCount: integer("breach_count").notNull().default(0),
    riskLevel: varchar("risk_level", { length: 20 }).notNull().default("unknown"),
    details: jsonb("details").$type<unknown>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("breach_checks_user_id_idx").on(table.userId)],
);

// ---------------------------------------------------------------------------
// Activity feed for dashboard
// ---------------------------------------------------------------------------

export const activityEvents = pgTable(
  "activity_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 40 }).notNull(),
    message: varchar("message", { length: 255 }).notNull(),
    meta: jsonb("meta").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("activity_events_user_id_idx").on(table.userId)],
);
