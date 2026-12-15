import { z } from "zod";

export const EXPENSE_CATEGORIES = [
  "Food",
  "Travel",
  "Shopping",
  "Bills",
  "Other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const ExpenseCategorySchema = z.enum(EXPENSE_CATEGORIES);

export const ReceiptExtractionSchema = z.object({
  title: z.string().min(1).describe("Merchant or store name on the receipt"),
  amount: z.number().nonnegative().describe("Total amount paid as a number"),
  category: ExpenseCategorySchema.describe("Best matching category"),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .describe("Receipt date in YYYY-MM-DD format; use today if unclear"),
  notes: z.string().optional().describe("Brief summary of items purchased"),
});

export type ReceiptExtraction = z.infer<typeof ReceiptExtractionSchema>;

export const CreateExpenseInputSchema = z.object({
  clientMutationId: z.string().min(4).max(64).optional(),
  title: z.string().trim().min(1).max(160),
  amount: z.number().positive().max(10_000_000),
  category: ExpenseCategorySchema,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(1000).optional(),
  receiptObjectKey: z.string().max(500).optional(),
});

export type CreateExpenseInput = z.infer<typeof CreateExpenseInputSchema>;

export const UpdateExpenseInputSchema = CreateExpenseInputSchema.omit({
  clientMutationId: true,
}).partial();

export type UpdateExpenseInput = z.infer<typeof UpdateExpenseInputSchema>;

export const ExpenseDtoSchema = z.object({
  id: z.string(),
  title: z.string(),
  amount: z.number(),
  category: ExpenseCategorySchema,
  date: z.string(),
  notes: z.string().nullable(),
  receiptObjectKey: z.string().nullable(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
});

export type ExpenseDto = z.infer<typeof ExpenseDtoSchema>;

export const ExpenseSummaryDtoSchema = z.object({
  total: z.number(),
  count: z.number(),
  byCategory: z.record(z.string(), z.number()),
});

export type ExpenseSummaryDto = z.infer<typeof ExpenseSummaryDtoSchema>;

export const AuthUserDtoSchema = z.object({
  id: z.string(),
  email: z.string().email(),
});

export type AuthUserDto = z.infer<typeof AuthUserDtoSchema>;
