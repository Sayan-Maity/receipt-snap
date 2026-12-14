import { EXPENSE_ROW_HEIGHT, ExpenseRow } from "@/components/ExpenseRow";
import { COLORS, FONTS, SPACING } from "@/constants/theme";
import {
  filterAndSumExpenses,
  useExpenseStore,
} from "@/store/useExpenseStore";
import {
  EXPENSE_CATEGORIES,
  type Expense,
  type ExpenseCategory,
} from "@/types/expense";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

const ROW_GAP = 10;

export default function ExpensesFeedScreen() {
  const router = useRouter();
  const expenses = useExpenseStore((s) => s.expenses);

  const [category, setCategory] = useState<ExpenseCategory | "All">("All");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(search), 180);
    return () => clearTimeout(id);
  }, [search]);

  const { filtered, total } = useMemo(
    () => filterAndSumExpenses(expenses, category, debouncedSearch),
    [expenses, category, debouncedSearch]
  );

  const handleOpenDetail = useCallback(
    (id: string) => {
      router.push({ pathname: "/expense/[id]", params: { id } });
    },
    [router]
  );

  const handleOpenAdd = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/add");
  }, [router]);

  const keyExtractor = useCallback((item: Expense) => item.id, []);

  const getItemLayout = useCallback(
    (_: ArrayLike<Expense> | null | undefined, index: number) => ({
      length: EXPENSE_ROW_HEIGHT + ROW_GAP,
      offset: (EXPENSE_ROW_HEIGHT + ROW_GAP) * index,
      index,
    }),
    []
  );

  const renderItem = useCallback(
    ({ item }: { item: Expense }) => (
      <ExpenseRow item={item} onPress={handleOpenDetail} />
    ),
    [handleOpenDetail]
  );

  return (
    <View style={styles.container}>
      <Animated.View
        entering={FadeInDown.duration(280)}
        style={styles.summaryCard}
      >
        <Text style={styles.summaryLabel}>
          {category === "All" ? "Total Logged" : `${category} Total`}
        </Text>
        <Text style={styles.summaryTotal}>₹{total.toFixed(2)}</Text>
        <Text style={styles.summaryCount}>
          {filtered.length} {filtered.length === 1 ? "receipt" : "receipts"}
        </Text>
      </Animated.View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={COLORS.muted} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search merchant or notes..."
          placeholderTextColor={COLORS.muted}
          clearButtonMode="while-editing"
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chipsRow}
      >
        {(["All", ...EXPENSE_CATEGORIES] as const).map((cat) => {
          const active = category === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => {
                Haptics.selectionAsync();
                setCategory(cat);
              }}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {cat}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <FlatList
        data={filtered}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        getItemLayout={getItemLayout}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ height: ROW_GAP }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={40} color={COLORS.muted} />
            <Text style={styles.emptyTitle}>No matching receipts</Text>
            <Text style={styles.emptySubtitle}>
              Tap + below to log or AI-scan your first receipt.
            </Text>
          </View>
        }
      />

      <Pressable
        onPress={handleOpenAdd}
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
        accessibilityLabel="Add expense"
      >
        <Ionicons name="add" size={28} color="#ffffff" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  summaryCard: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    padding: SPACING.lg,
    gap: 2,
  },
  summaryLabel: {
    color: "#dbeafe",
    fontSize: 13,
    fontFamily: FONTS.semiBold,
  },
  summaryTotal: {
    color: "#ffffff",
    fontSize: 30,
    fontFamily: FONTS.bold,
  },
  summaryCount: {
    color: "#bfdbfe",
    fontSize: 12,
    fontFamily: FONTS.regular,
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: COLORS.text,
  },
  chipsScroll: {
    flexGrow: 0,
    marginTop: SPACING.md,
  },
  chipsRow: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  chip: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 13,
    fontFamily: FONTS.semiBold,
    color: COLORS.text,
  },
  chipTextActive: {
    color: "#ffffff",
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: 96,
    flexGrow: 1,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  emptySubtitle: {
    fontSize: 13,
    fontFamily: FONTS.regular,
    color: COLORS.muted,
    textAlign: "center",
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  fabPressed: {
    transform: [{ scale: 0.94 }],
  },
});
