import { COLORS, FONTS, SPACING } from "@/constants/theme";
import { type Expense } from "@/types/expense";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export const EXPENSE_ROW_HEIGHT = 76;

export const ExpenseRow = React.memo(function ExpenseRow({
  item,
  onPress,
}: {
  item: Expense;
  onPress: (id: string) => void;
}) {
  return (
    <Pressable
      onPress={() => onPress(item.id)}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      {item.receiptUri ? (
        <Image
          source={{ uri: item.receiptUri }}
          style={styles.thumb}
          contentFit="cover"
          transition={150}
        />
      ) : (
        <View style={styles.iconFallback}>
          <Ionicons name="receipt-outline" size={22} color={COLORS.primary} />
        </View>
      )}

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.meta}>
          {item.category} · {item.date}
        </Text>
      </View>

      <Text style={styles.amount}>₹{item.amount.toFixed(2)}</Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    height: EXPENSE_ROW_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    paddingHorizontal: SPACING.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.md,
  },
  rowPressed: {
    opacity: 0.78,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: COLORS.border,
  },
  iconFallback: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 15,
    fontFamily: FONTS.semiBold,
    color: COLORS.text,
  },
  meta: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    color: COLORS.muted,
  },
  amount: {
    fontSize: 15,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
});
