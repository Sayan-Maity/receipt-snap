import { deleteReceiptImage } from "@/services/receiptFiles";
import { type Expense, type ExpenseCategory } from "@/types/expense";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";

const ssrSafeStorage: StateStorage = {
  getItem: async (name) => {
    if (Platform.OS === "web" && typeof window === "undefined") return null;
    return AsyncStorage.getItem(name);
  },
  setItem: async (name, value) => {
    if (Platform.OS === "web" && typeof window === "undefined") return;
    return AsyncStorage.setItem(name, value);
  },
  removeItem: async (name) => {
    if (Platform.OS === "web" && typeof window === "undefined") return;
    return AsyncStorage.removeItem(name);
  },
};

type NewExpenseInput = Omit<Expense, "id" | "createdAt">;
type UpdateExpenseInput = Partial<NewExpenseInput>;

type ExpenseState = {
  expenses: Expense[];
  biometricLockEnabled: boolean;
  hydrated: boolean;
  addExpense: (input: NewExpenseInput) => Expense;
  updateExpense: (id: string, updates: UpdateExpenseInput) => void;
  deleteExpense: (id: string) => void;
  clearAll: () => void;
  seedDemoExpenses: () => void;
  setBiometricEnabledState: (enabled: boolean) => void;
  setHydrated: (hydrated: boolean) => void;
};

const DEMO_EXPENSES: Expense[] = [
  {
    id: "demo-1",
    title: "Blue Tokai Coffee",
    amount: 340,
    category: "Food",
    date: "2026-12-13",
    notes: "Iced americano + croissant",
    createdAt: 1765600000000,
  },
  {
    id: "demo-2",
    title: "Metro Card Recharge",
    amount: 500,
    category: "Travel",
    date: "2026-12-12",
    notes: "Monthly commute pass",
    createdAt: 1765513600000,
  },
  {
    id: "demo-3",
    title: "Cloud Fiber Internet",
    amount: 999,
    category: "Bills",
    date: "2026-12-10",
    notes: "100 Mbps monthly bill",
    createdAt: 1765340800000,
  },
];

export function filterAndSumExpenses(
  expenses: Expense[],
  category: ExpenseCategory | "All",
  searchQuery: string
) {
  const q = searchQuery.trim().toLowerCase();
  const filtered = expenses.filter((item) => {
    const matchesCategory = category === "All" || item.category === category;
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      (item.notes?.toLowerCase().includes(q) ?? false);
    return matchesCategory && matchesQuery;
  });

  const total = filtered.reduce((sum, item) => sum + item.amount, 0);
  return { filtered, total };
}

export const useExpenseStore = create<ExpenseState>()(
  persist(
    (set) => ({
      expenses: DEMO_EXPENSES,
      biometricLockEnabled: false,
      hydrated: false,

      addExpense: (input) => {
        const next: Expense = {
          ...input,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: Date.now(),
        };
        set((state) => ({ expenses: [next, ...state.expenses] }));
        return next;
      },

      updateExpense: (id, updates) =>
        set((state) => ({
          expenses: state.expenses.map((item) => {
            if (item.id !== id) return item;
            if (
              updates.receiptUri !== undefined &&
              item.receiptUri &&
              updates.receiptUri !== item.receiptUri
            ) {
              deleteReceiptImage(item.receiptUri);
            }
            return { ...item, ...updates };
          }),
        })),

      deleteExpense: (id) =>
        set((state) => {
          const target = state.expenses.find((item) => item.id === id);
          deleteReceiptImage(target?.receiptUri);
          return {
            expenses: state.expenses.filter((item) => item.id !== id),
          };
        }),

      clearAll: () =>
        set((state) => {
          for (const item of state.expenses) {
            deleteReceiptImage(item.receiptUri);
          }
          return { expenses: [] };
        }),

      seedDemoExpenses: () => set({ expenses: DEMO_EXPENSES }),

      setBiometricEnabledState: (enabled) =>
        set({ biometricLockEnabled: enabled }),

      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: "receipt-snap-expenses-v1",
      storage: createJSONStorage(() => ssrSafeStorage),
      partialize: (state) => ({
        expenses: state.expenses,
        biometricLockEnabled: state.biometricLockEnabled,
      }),
      onRehydrateStorage: () => (_state, error) => {
        if (error) {
          console.warn("Failed to rehydrate expenses:", error);
        }
        useExpenseStore.setState({ hydrated: true });
      },
    }
  )
);
