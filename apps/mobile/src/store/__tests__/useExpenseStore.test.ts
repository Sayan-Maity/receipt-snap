import {
  filterAndSumExpenses,
  useExpenseStore,
} from "@/store/useExpenseStore";
import { type Expense } from "@/types/expense";
import { describe, expect, it } from "@jest/globals";

const SAMPLE: Expense[] = [
  {
    id: "1",
    title: "Blue Tokai",
    amount: 250,
    category: "Food",
    date: "2026-12-13",
    notes: "Cold brew",
    createdAt: 1,
  },
  {
    id: "2",
    title: "Uber Airport",
    amount: 450,
    category: "Travel",
    date: "2026-12-12",
    createdAt: 2,
  },
  {
    id: "3",
    title: "Corner Bakery",
    amount: 150,
    category: "Food",
    date: "2026-12-11",
    createdAt: 3,
  },
];

describe("filterAndSumExpenses", () => {
  it("sums all expenses when category is All and query is empty", () => {
    const res = filterAndSumExpenses(SAMPLE, "All", "");
    expect(res.filtered).toHaveLength(3);
    expect(res.total).toBe(850);
  });

  it("filters by category and search query across title and notes", () => {
    const foodOnly = filterAndSumExpenses(SAMPLE, "Food", "");
    expect(foodOnly.filtered).toHaveLength(2);
    expect(foodOnly.total).toBe(400);

    const byNote = filterAndSumExpenses(SAMPLE, "Food", "brew");
    expect(byNote.filtered).toHaveLength(1);
    expect(byNote.filtered[0].id).toBe("1");
    expect(byNote.total).toBe(250);
  });
});

describe("useExpenseStore CRUD", () => {
  it("adds, updates, and deletes an expense", () => {
    useExpenseStore.getState().clearAll();

    const created = useExpenseStore.getState().addExpense({
      title: "Cafe",
      amount: 120,
      category: "Food",
      date: "2026-12-14",
    });
    expect(useExpenseStore.getState().expenses).toHaveLength(1);

    useExpenseStore
      .getState()
      .updateExpense(created.id, { title: "Cafe Updated", amount: 180 });
    const updated = useExpenseStore.getState().expenses[0];
    expect(updated.title).toBe("Cafe Updated");
    expect(updated.amount).toBe(180);

    useExpenseStore.getState().deleteExpense(created.id);
    expect(useExpenseStore.getState().expenses).toHaveLength(0);
  });
});
