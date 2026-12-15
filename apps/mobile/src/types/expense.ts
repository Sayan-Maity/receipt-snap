import {
  EXPENSE_CATEGORIES,
  ReceiptExtractionSchema,
  type ExpenseCategory,
  type ReceiptExtraction,
} from "@receipt-snap/contracts";

export {
  EXPENSE_CATEGORIES,
  ReceiptExtractionSchema,
  type ExpenseCategory,
  type ReceiptExtraction,
};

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
