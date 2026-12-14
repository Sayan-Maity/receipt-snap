import { COLORS, FONTS, SPACING } from "@/constants/theme";
import { useExpenseStore } from "@/store/useExpenseStore";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

export default function ExpenseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const expense = useExpenseStore((s) =>
    s.expenses.find((item) => item.id === id)
  );
  const deleteExpense = useExpenseStore((s) => s.deleteExpense);

  if (!expense) {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>Expense not found</Text>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const handleDelete = () => {
    Alert.alert("Delete Expense", `Remove "${expense.title}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          deleteExpense(expense.id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          router.back();
        },
      },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: expense.title }} />

      <View style={styles.card}>
        <Text style={styles.category}>{expense.category}</Text>
        <Text style={styles.amount}>₹{expense.amount.toFixed(2)}</Text>
        <Text style={styles.date}>Date: {expense.date}</Text>
        {expense.notes ? <Text style={styles.notes}>{expense.notes}</Text> : null}
      </View>

      {expense.receiptUri ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Attached Receipt</Text>
          <Image
            source={{ uri: expense.receiptUri }}
            style={styles.receipt}
            contentFit="contain"
          />
        </View>
      ) : null}

      <View style={styles.actions}>
        <Pressable
          style={styles.editBtn}
          onPress={() =>
            router.push({ pathname: "/add", params: { id: expense.id } })
          }
        >
          <Text style={styles.editText}>Edit Expense</Text>
        </Pressable>
        <Pressable style={styles.deleteBtn} onPress={handleDelete}>
          <Text style={styles.deleteText}>Delete Expense</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: COLORS.bg,
  },
  container: {
    padding: SPACING.lg,
    gap: SPACING.md,
    backgroundColor: COLORS.bg,
    flexGrow: 1,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: SPACING.lg,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  category: {
    fontSize: 12,
    fontFamily: FONTS.bold,
    textTransform: "uppercase",
    color: COLORS.primary,
  },
  title: {
    fontSize: 18,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  amount: {
    fontSize: 32,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  date: {
    fontSize: 13,
    fontFamily: FONTS.regular,
    color: COLORS.muted,
  },
  notes: {
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    marginTop: 4,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontFamily: FONTS.semiBold,
    color: COLORS.text,
  },
  receipt: {
    width: "100%",
    height: 340,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
  },
  actions: {
    gap: 10,
  },
  editBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  editText: {
    color: "#ffffff",
    fontSize: 15,
    fontFamily: FONTS.bold,
  },
  deleteBtn: {
    backgroundColor: COLORS.dangerSoft,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  deleteText: {
    color: COLORS.danger,
    fontSize: 15,
    fontFamily: FONTS.bold,
  },
  backBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },
  backText: {
    color: "#ffffff",
    fontFamily: FONTS.semiBold,
  },
});
