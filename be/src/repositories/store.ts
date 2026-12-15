import {
  and,
  desc,
  eq,
  gt,
  ilike,
  isNull,
  lt,
  or,
  sql,
} from "drizzle-orm";
import crypto from "node:crypto";
import type { DbHandle } from "../db/client.js";
import {
  EXPENSE_CATEGORIES,
  aiScanUsage,
  expenses,
  refreshTokens,
  users,
} from "../db/schema.js";

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export type UserRecord = {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
};

export type RefreshTokenRecord = {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
};

export type ExpenseRecord = {
  id: string;
  userId: string;
  clientMutationId: string | null;
  title: string;
  amountCents: number;
  category: ExpenseCategory;
  date: string;
  notes: string | null;
  receiptObjectKey: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
};

export type ListExpensesQuery = {
  userId: string;
  cursor?: string; // base64url(`${date}|${id}`)
  limit: number;
  category?: ExpenseCategory;
  q?: string;
  updatedSince?: string;
};

export type ExpenseSummary = {
  totalCents: number;
  count: number;
  byCategory: Record<string, number>;
};

export interface DataStore {
  ping(): Promise<boolean>;
  close(): Promise<void>;

  createUser(email: string, passwordHash: string): Promise<UserRecord>;
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  deleteUser(userId: string): Promise<boolean>;

  saveRefreshToken(
    userId: string,
    tokenHash: string,
    expiresAt: Date
  ): Promise<void>;
  findRefreshToken(tokenHash: string): Promise<RefreshTokenRecord | null>;
  revokeRefreshToken(tokenHash: string): Promise<void>;
  revokeAllUserRefreshTokens(userId: string): Promise<void>;

  listExpenses(query: ListExpensesQuery): Promise<{
    items: ExpenseRecord[];
    nextCursor: string | null;
  }>;
  getSummary(userId: string): Promise<ExpenseSummary>;
  createExpense(input: {
    userId: string;
    clientMutationId?: string;
    title: string;
    amountCents: number;
    category: ExpenseCategory;
    date: string;
    notes?: string;
    receiptObjectKey?: string;
  }): Promise<ExpenseRecord>;
  updateExpense(
    userId: string,
    id: string,
    updates: Partial<{
      title: string;
      amountCents: number;
      category: ExpenseCategory;
      date: string;
      notes: string | null;
      receiptObjectKey: string | null;
    }>
  ): Promise<ExpenseRecord | null>;
  softDeleteExpense(userId: string, id: string): Promise<boolean>;

  consumeAiScanQuota(
    userId: string,
    dayKey: string,
    limit: number
  ): Promise<{ allowed: boolean; remaining: number }>;
}

export function encodeCursor(date: string, id: string): string {
  return Buffer.from(`${date}|${id}`, "utf8").toString("base64url");
}

export function decodeCursor(
  cursor?: string
): { date: string; id: string } | null {
  if (!cursor) return null;
  try {
    const raw = Buffer.from(cursor, "base64url").toString("utf8");
    const [date, id] = raw.split("|");
    if (!date || !id) return null;
    return { date, id };
  } catch {
    return null;
  }
}

export class PostgresStore implements DataStore {
  constructor(
    private db: DbHandle,
    private closePool: () => Promise<void>
  ) {}

  async ping() {
    await this.db.execute(sql`SELECT 1`);
    return true;
  }

  async close() {
    await this.closePool();
  }

  async createUser(email: string, passwordHash: string) {
    const [row] = await this.db
      .insert(users)
      .values({ email: email.toLowerCase(), passwordHash })
      .returning();
    return row;
  }

  async findUserByEmail(email: string) {
    const [row] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);
    return row ?? null;
  }

  async findUserById(id: string) {
    const [row] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return row ?? null;
  }

  async deleteUser(userId: string) {
    const [deleted] = await this.db
      .delete(users)
      .where(eq(users.id, userId))
      .returning({ id: users.id });
    return Boolean(deleted);
  }

  async saveRefreshToken(userId: string, tokenHash: string, expiresAt: Date) {
    await this.db
      .insert(refreshTokens)
      .values({ userId, tokenHash, expiresAt });
  }

  async findRefreshToken(tokenHash: string) {
    const [row] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, tokenHash))
      .limit(1);
    return row ?? null;
  }

  async revokeRefreshToken(tokenHash: string) {
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.tokenHash, tokenHash));
  }

  async revokeAllUserRefreshTokens(userId: string) {
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(
        and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt))
      );
  }

  async listExpenses(query: ListExpensesQuery) {
    const conditions = [eq(expenses.userId, query.userId)];

    if (query.updatedSince) {
      conditions.push(gt(expenses.updatedAt, new Date(query.updatedSince)));
    } else {
      conditions.push(isNull(expenses.deletedAt));
    }

    if (query.category) {
      conditions.push(eq(expenses.category, query.category));
    }

    if (query.q?.trim()) {
      const pattern = `%${query.q.trim()}%`;
      conditions.push(
        or(ilike(expenses.title, pattern), ilike(expenses.notes, pattern))!
      );
    }

    const parsedCursor = decodeCursor(query.cursor);
    if (parsedCursor) {
      conditions.push(
        or(
          lt(expenses.date, parsedCursor.date),
          and(
            eq(expenses.date, parsedCursor.date),
            lt(expenses.id, parsedCursor.id)
          )
        )!
      );
    }

    const rows = await this.db
      .select()
      .from(expenses)
      .where(and(...conditions))
      .orderBy(desc(expenses.date), desc(expenses.id))
      .limit(query.limit + 1);

    const hasMore = rows.length > query.limit;
    const sliced = hasMore ? rows.slice(0, query.limit) : rows;
    const last = sliced[sliced.length - 1];

    return {
      items: sliced.map((r) => ({
        ...r,
        category: r.category as ExpenseCategory,
      })),
      nextCursor: hasMore && last ? encodeCursor(last.date, last.id) : null,
    };
  }

  async getSummary(userId: string): Promise<ExpenseSummary> {
    const rows = await this.db
      .select({
        category: expenses.category,
        totalCents: sql<number>`COALESCE(SUM(${expenses.amountCents}), 0)::bigint`,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(expenses)
      .where(and(eq(expenses.userId, userId), isNull(expenses.deletedAt)))
      .groupBy(expenses.category);

    const byCategory: Record<string, number> = {};
    let totalCents = 0;
    let count = 0;

    for (const row of rows) {
      const catTotal = Number(row.totalCents);
      byCategory[row.category] = catTotal;
      totalCents += catTotal;
      count += Number(row.count);
    }

    return { totalCents, count, byCategory };
  }

  async createExpense(input: {
    userId: string;
    clientMutationId?: string;
    title: string;
    amountCents: number;
    category: ExpenseCategory;
    date: string;
    notes?: string;
    receiptObjectKey?: string;
  }) {
    if (input.clientMutationId) {
      const [existing] = await this.db
        .select()
        .from(expenses)
        .where(
          and(
            eq(expenses.userId, input.userId),
            eq(expenses.clientMutationId, input.clientMutationId)
          )
        )
        .limit(1);
      if (existing) {
        return { ...existing, category: existing.category as ExpenseCategory };
      }
    }

    const [created] = await this.db
      .insert(expenses)
      .values({
        userId: input.userId,
        clientMutationId: input.clientMutationId ?? null,
        title: input.title,
        amountCents: input.amountCents,
        category: input.category,
        date: input.date,
        notes: input.notes ?? null,
        receiptObjectKey: input.receiptObjectKey ?? null,
      })
      .returning();

    return { ...created, category: created.category as ExpenseCategory };
  }

  async updateExpense(
    userId: string,
    id: string,
    updates: Partial<{
      title: string;
      amountCents: number;
      category: ExpenseCategory;
      date: string;
      notes: string | null;
      receiptObjectKey: string | null;
    }>
  ) {
    const [updated] = await this.db
      .update(expenses)
      .set({ ...updates, updatedAt: new Date() })
      .where(
        and(
          eq(expenses.id, id),
          eq(expenses.userId, userId),
          isNull(expenses.deletedAt)
        )
      )
      .returning();

    return updated
      ? { ...updated, category: updated.category as ExpenseCategory }
      : null;
  }

  async softDeleteExpense(userId: string, id: string) {
    const [deleted] = await this.db
      .update(expenses)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(
        and(
          eq(expenses.id, id),
          eq(expenses.userId, userId),
          isNull(expenses.deletedAt)
        )
      )
      .returning({ id: expenses.id });

    return Boolean(deleted);
  }

  async consumeAiScanQuota(userId: string, dayKey: string, limit: number) {
    const [row] = await this.db
      .insert(aiScanUsage)
      .values({ userId, dayKey, scanCount: 1 })
      .onConflictDoUpdate({
        target: [aiScanUsage.userId, aiScanUsage.dayKey],
        set: { scanCount: sql`${aiScanUsage.scanCount} + 1` },
      })
      .returning();

    const allowed = row.scanCount <= limit;
    return {
      allowed,
      remaining: Math.max(0, limit - row.scanCount),
    };
  }
}

export class InMemoryStore implements DataStore {
  private users = new Map<string, UserRecord>();
  private tokens = new Map<string, RefreshTokenRecord>();
  private expenses = new Map<string, ExpenseRecord>();
  private usage = new Map<string, number>();

  async ping() {
    return true;
  }

  async close() {}

  async createUser(email: string, passwordHash: string) {
    const record: UserRecord = {
      id: crypto.randomUUID(),
      email: email.toLowerCase(),
      passwordHash,
      createdAt: new Date(),
    };
    this.users.set(record.id, record);
    return record;
  }

  async findUserByEmail(email: string) {
    const target = email.toLowerCase();
    for (const user of this.users.values()) {
      if (user.email === target) return user;
    }
    return null;
  }

  async findUserById(id: string) {
    return this.users.get(id) ?? null;
  }

  async deleteUser(userId: string) {
    const existed = this.users.delete(userId);
    if (!existed) return false;
    for (const [k, tok] of this.tokens.entries()) {
      if (tok.userId === userId) this.tokens.delete(k);
    }
    for (const [k, exp] of this.expenses.entries()) {
      if (exp.userId === userId) this.expenses.delete(k);
    }
    for (const k of this.usage.keys()) {
      if (k.startsWith(`${userId}:`)) this.usage.delete(k);
    }
    return true;
  }

  async saveRefreshToken(userId: string, tokenHash: string, expiresAt: Date) {
    this.tokens.set(tokenHash, {
      id: crypto.randomUUID(),
      userId,
      tokenHash,
      expiresAt,
      revokedAt: null,
    });
  }

  async findRefreshToken(tokenHash: string) {
    return this.tokens.get(tokenHash) ?? null;
  }

  async revokeRefreshToken(tokenHash: string) {
    const existing = this.tokens.get(tokenHash);
    if (existing) existing.revokedAt = new Date();
  }

  async revokeAllUserRefreshTokens(userId: string) {
    for (const tok of this.tokens.values()) {
      if (tok.userId === userId && !tok.revokedAt) {
        tok.revokedAt = new Date();
      }
    }
  }

  async listExpenses(query: ListExpensesQuery) {
    const parsedCursor = decodeCursor(query.cursor);
    const q = query.q?.trim().toLowerCase();

    const matching = [...this.expenses.values()]
      .filter((e) => e.userId === query.userId)
      .filter((e) =>
        query.updatedSince
          ? e.updatedAt.getTime() > new Date(query.updatedSince).getTime()
          : e.deletedAt === null
      )
      .filter((e) => !query.category || e.category === query.category)
      .filter(
        (e) =>
          !q ||
          e.title.toLowerCase().includes(q) ||
          (e.notes?.toLowerCase().includes(q) ?? false)
      )
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.id.localeCompare(a.id);
      })
      .filter((e) => {
        if (!parsedCursor) return true;
        if (e.date !== parsedCursor.date) {
          return e.date < parsedCursor.date;
        }
        return e.id < parsedCursor.id;
      });

    const hasMore = matching.length > query.limit;
    const items = hasMore ? matching.slice(0, query.limit) : matching;
    const last = items[items.length - 1];

    return {
      items,
      nextCursor: hasMore && last ? encodeCursor(last.date, last.id) : null,
    };
  }

  async getSummary(userId: string): Promise<ExpenseSummary> {
    const byCategory: Record<string, number> = {};
    let totalCents = 0;
    let count = 0;

    for (const e of this.expenses.values()) {
      if (e.userId !== userId || e.deletedAt !== null) continue;
      byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amountCents;
      totalCents += e.amountCents;
      count += 1;
    }

    return { totalCents, count, byCategory };
  }

  async createExpense(input: {
    userId: string;
    clientMutationId?: string;
    title: string;
    amountCents: number;
    category: ExpenseCategory;
    date: string;
    notes?: string;
    receiptObjectKey?: string;
  }) {
    if (input.clientMutationId) {
      for (const existing of this.expenses.values()) {
        if (
          existing.userId === input.userId &&
          existing.clientMutationId === input.clientMutationId
        ) {
          return existing;
        }
      }
    }

    const now = new Date();
    const record: ExpenseRecord = {
      id: crypto.randomUUID(),
      userId: input.userId,
      clientMutationId: input.clientMutationId ?? null,
      title: input.title,
      amountCents: input.amountCents,
      category: input.category,
      date: input.date,
      notes: input.notes ?? null,
      receiptObjectKey: input.receiptObjectKey ?? null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    this.expenses.set(record.id, record);
    return record;
  }

  async updateExpense(
    userId: string,
    id: string,
    updates: Partial<{
      title: string;
      amountCents: number;
      category: ExpenseCategory;
      date: string;
      notes: string | null;
      receiptObjectKey: string | null;
    }>
  ) {
    const existing = this.expenses.get(id);
    if (!existing || existing.userId !== userId || existing.deletedAt !== null) {
      return null;
    }
    const updated: ExpenseRecord = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };
    this.expenses.set(id, updated);
    return updated;
  }

  async softDeleteExpense(userId: string, id: string) {
    const existing = this.expenses.get(id);
    if (!existing || existing.userId !== userId || existing.deletedAt !== null) {
      return false;
    }
    existing.deletedAt = new Date();
    existing.updatedAt = new Date();
    return true;
  }

  async consumeAiScanQuota(userId: string, dayKey: string, limit: number) {
    const key = `${userId}:${dayKey}`;
    const next = (this.usage.get(key) ?? 0) + 1;
    this.usage.set(key, next);
    return {
      allowed: next <= limit,
      remaining: Math.max(0, limit - next),
    };
  }
}
