import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { EXPENSE_CATEGORIES } from "../db/schema.js";
import type { DataStore, ExpenseRecord } from "../repositories/store.js";

const ExpenseDtoSchema = z.object({
  id: z.string(),
  title: z.string(),
  amount: z.number(),
  category: z.enum(EXPENSE_CATEGORIES),
  date: z.string(),
  notes: z.string().nullable(),
  receiptObjectKey: z.string().nullable(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
});

const CreateExpenseSchema = z.object({
  clientMutationId: z.string().min(4).max(64).optional(),
  title: z.string().trim().min(1).max(160),
  amount: z.number().positive().max(10_000_000),
  category: z.enum(EXPENSE_CATEGORIES),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(1000).optional(),
  receiptObjectKey: z.string().max(500).optional(),
});

const UpdateExpenseSchema = CreateExpenseSchema.omit({
  clientMutationId: true,
}).partial();

const ListQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  category: z.enum(EXPENSE_CATEGORIES).optional(),
  q: z.string().max(100).optional(),
  updatedSince: z.string().datetime().optional(),
});

function toDto(row: ExpenseRecord) {
  return {
    id: row.id,
    title: row.title,
    amount: row.amountCents / 100,
    category: row.category,
    date: row.date,
    notes: row.notes,
    receiptObjectKey: row.receiptObjectKey,
    updatedAt: row.updatedAt.toISOString(),
    deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
  };
}

export async function registerExpenseRoutes(
  app: FastifyInstance,
  store: DataStore
) {
  const r = app.withTypeProvider<ZodTypeProvider>();

  r.get(
    "/api/v1/expenses",
    {
      preHandler: [app.authenticate],
      schema: {
        tags: ["Expenses"],
        querystring: ListQuerySchema,
        response: {
          200: z.object({
            items: z.array(ExpenseDtoSchema),
            nextCursor: z.string().nullable(),
          }),
        },
      },
    },
    async (req) => {
      const result = await store.listExpenses({
        userId: req.user.sub,
        cursor: req.query.cursor,
        limit: req.query.limit,
        category: req.query.category,
        q: req.query.q,
        updatedSince: req.query.updatedSince,
      });

      return {
        items: result.items.map(toDto),
        nextCursor: result.nextCursor,
      };
    }
  );

  r.get(
    "/api/v1/expenses/summary",
    {
      preHandler: [app.authenticate],
      schema: {
        tags: ["Expenses"],
        response: {
          200: z.object({
            total: z.number(),
            count: z.number(),
            byCategory: z.record(z.string(), z.number()),
          }),
        },
      },
    },
    async (req) => {
      const summary = await store.getSummary(req.user.sub);
      const byCategory: Record<string, number> = {};
      for (const [k, v] of Object.entries(summary.byCategory)) {
        byCategory[k] = v / 100;
      }
      return {
        total: summary.totalCents / 100,
        count: summary.count,
        byCategory,
      };
    }
  );

  r.post(
    "/api/v1/expenses",
    {
      preHandler: [app.authenticate],
      schema: {
        tags: ["Expenses"],
        body: CreateExpenseSchema,
        response: {
          201: ExpenseDtoSchema,
        },
      },
    },
    async (req, reply) => {
      const created = await store.createExpense({
        userId: req.user.sub,
        clientMutationId: req.body.clientMutationId,
        title: req.body.title,
        amountCents: Math.round(req.body.amount * 100),
        category: req.body.category,
        date: req.body.date,
        notes: req.body.notes,
        receiptObjectKey: req.body.receiptObjectKey,
      });
      return reply.code(201).send(toDto(created));
    }
  );

  r.patch(
    "/api/v1/expenses/:id",
    {
      preHandler: [app.authenticate],
      schema: {
        tags: ["Expenses"],
        params: z.object({ id: z.string().uuid() }),
        body: UpdateExpenseSchema,
        response: {
          200: ExpenseDtoSchema,
          404: z.object({ error: z.string() }),
        },
      },
    },
    async (req, reply) => {
      const { amount, ...rest } = req.body;
      const updated = await store.updateExpense(req.user.sub, req.params.id, {
        ...rest,
        ...(amount !== undefined
          ? { amountCents: Math.round(amount * 100) }
          : {}),
      });
      if (!updated) {
        return reply.code(404).send({ error: "Expense not found" });
      }
      return toDto(updated);
    }
  );

  r.delete(
    "/api/v1/expenses/:id",
    {
      preHandler: [app.authenticate],
      schema: {
        tags: ["Expenses"],
        params: z.object({ id: z.string().uuid() }),
        response: {
          204: z.undefined(),
          404: z.object({ error: z.string() }),
        },
      },
    },
    async (req, reply) => {
      const ok = await store.softDeleteExpense(req.user.sub, req.params.id);
      if (!ok) {
        return reply.code(404).send({ error: "Expense not found" });
      }
      return reply.code(204).send(undefined);
    }
  );
}
