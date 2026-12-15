import { ExpenseRow } from "@/components/ExpenseRow";
import { type Expense } from "@/types/expense";
import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";

const EXPENSE: Expense = {
  id: "exp-1",
  title: "Fresh Market",
  amount: 420.5,
  category: "Shopping",
  date: "2026-12-14",
  createdAt: 1000,
};

describe("ExpenseRow", () => {
  it("renders title, category, formatted amount, and fires onPress with id", async () => {
    const onPress = jest.fn();
    await render(<ExpenseRow item={EXPENSE} onPress={onPress} />);

    expect(screen.getByText("Fresh Market")).toBeTruthy();
    expect(screen.getByText("Shopping · 2026-12-14")).toBeTruthy();
    expect(screen.getByText("₹420.50")).toBeTruthy();

    await fireEvent.press(screen.getByText("Fresh Market"));
    expect(onPress).toHaveBeenCalledWith("exp-1");
  });
});
