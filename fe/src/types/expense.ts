import { z } from "zod";

export const EXPENSE_CATEGORIES = [
  "Food",
  "Travel",
  "Shopping",
  "Bills",
  "Other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export type Expense = {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  date: string; // YYYY-MM-DD
  notes?: string;
  receiptUri?: string;
  createdAt: number;
};

export const ReceiptExtractionSchema = z.object({
  title: z.string().min(1).describe("Merchant or store name on the receipt"),
  amount: z.number().nonnegative().describe("Total amount paid as a number"),
  category: z.enum(EXPENSE_CATEGORIES).describe("Best matching category"),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .describe("Receipt date in YYYY-MM-DD format; use today if unclear"),
  notes: z.string().optional().describe("Brief summary of items purchased"),
});

export type ReceiptExtraction = z.infer<typeof ReceiptExtractionSchema>;
