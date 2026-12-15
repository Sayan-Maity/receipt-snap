import {
  bigint,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const EXPENSE_CATEGORIES = [
  "Food",
  "Travel",
  "Shopping",
  "Bills",
  "Other",
] as const;

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const refreshTokens = pgTable(
  "refresh_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("idx_refresh_tokens_user").on(table.userId)]
);

export const expenses = pgTable(
  "expenses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Client-generated UUID prevents duplicate inserts on offline retries
    clientMutationId: varchar("client_mutation_id", { length: 64 }),
    title: varchar("title", { length: 160 }).notNull(),
    // Store integer minor units (paise/cents) to avoid floating-point rounding bugs
    amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
    category: varchar("category", { length: 32 }).notNull(),
    date: varchar("date", { length: 10 }).notNull(),
    notes: text("notes"),
    receiptObjectKey: text("receipt_object_key"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    // Soft-delete allows multi-device delta sync to propagate deletions
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    index("idx_expenses_user_date_id").on(table.userId, table.date, table.id),
    index("idx_expenses_user_updated").on(table.userId, table.updatedAt),
    uniqueIndex("idx_expenses_user_mutation").on(
      table.userId,
      table.clientMutationId
    ),
  ]
);

export const aiScanUsage = pgTable(
  "ai_scan_usage",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dayKey: varchar("day_key", { length: 10 }).notNull(),
    scanCount: integer("scan_count").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.userId, table.dayKey] })]
);
