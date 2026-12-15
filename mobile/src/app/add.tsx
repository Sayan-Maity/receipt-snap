import { AuthPromptModal } from "@/components/AuthPromptModal";
import { COLORS, FONTS, SPACING } from "@/constants/theme";
import {
  createExpenseOnBackend,
  getApiBaseUrl,
} from "@/services/apiClient";
import { persistReceiptImage } from "@/services/receiptFiles";
import { scanReceiptWithAI } from "@/services/receiptScanner";
import { getAuthSession, getGeminiApiKey } from "@/services/secrets";
import { useExpenseStore } from "@/store/useExpenseStore";
import { EXPENSE_CATEGORIES, type ExpenseCategory } from "@/types/expense";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

export default function AddExpenseModal() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useExpenseStore((s) =>
    id ? s.expenses.find((item) => item.id === id) : undefined
  );
  const addExpense = useExpenseStore((s) => s.addExpense);
  const updateExpense = useExpenseStore((s) => s.updateExpense);
  const isEditing = Boolean(existing);

  const [title, setTitle] = useState(existing?.title ?? "");
  const [amount, setAmount] = useState(
    existing ? String(existing.amount) : ""
  );
  const [category, setCategory] = useState<ExpenseCategory>(
    existing?.category ?? "Food"
  );
  const [date, setDate] = useState(
    () => existing?.date ?? new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [receiptUri, setReceiptUri] = useState<string | undefined>(
    existing?.receiptUri
  );
  const [receiptBase64, setReceiptBase64] = useState<string | undefined>();
  const [receiptMime, setReceiptMime] = useState<string>("image/jpeg");
  const [scanning, setScanning] = useState(false);
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [errors, setErrors] = useState<{ title?: string; amount?: string }>({});

  const pickImage = async (fromCamera: boolean) => {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!perm.granted) {
      if (!perm.canAskAgain) {
        Alert.alert(
          "Permission Blocked",
          "Enable camera/photo access in Settings to attach receipts.",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Open Settings", onPress: () => Linking.openSettings() },
          ]
        );
      } else {
        Alert.alert("Permission Required", "Access is needed for receipts.");
      }
      return;
    }

    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: ["images"],
      quality: 0.65,
      base64: true,
    };

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setReceiptUri(asset.uri);
      setReceiptBase64(asset.base64 ?? undefined);
      setReceiptMime(asset.mimeType ?? "image/jpeg");
    }
  };

  const runAIScan = async () => {
    if (!receiptBase64) return;
    setScanning(true);
    try {
      const extracted = await scanReceiptWithAI(receiptBase64, receiptMime);
      setTitle(extracted.title);
      setAmount(String(extracted.amount));
      setCategory(extracted.category);
      setDate(extracted.date);
      if (extracted.notes) setNotes(extracted.notes);
      setErrors({});
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        "Scan Failed",
        err instanceof Error ? err.message : "Could not scan receipt."
      );
    } finally {
      setScanning(false);
    }
  };

  const handleAIScan = async () => {
    if (!receiptBase64) {
      Alert.alert("No Receipt", "Attach or snap a receipt photo first.");
      return;
    }

    if (getApiBaseUrl()) {
      const [session, byokKey] = await Promise.all([
        getAuthSession(),
        getGeminiApiKey(),
      ]);
      if (!session && !byokKey && !process.env.EXPO_PUBLIC_GEMINI_API_KEY) {
        setAuthModalVisible(true);
        return;
      }
    }

    await runAIScan();
  };

  const handleSave = async () => {
    const nextErrors: { title?: string; amount?: string } = {};
    const parsedAmount = Number(amount);

    if (!title.trim()) nextErrors.title = "Merchant or title is required";
    if (!amount.trim() || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      nextErrors.amount = "Enter a valid amount greater than 0";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const stableReceiptUri = receiptUri
      ? await persistReceiptImage(receiptUri)
      : undefined;

    const payload = {
      title: title.trim(),
      amount: parsedAmount,
      category,
      date: date.trim() || new Date().toISOString().slice(0, 10),
      notes: notes.trim() || undefined,
      receiptUri: stableReceiptUri,
    };

    if (existing) {
      updateExpense(existing.id, payload);
    } else {
      const created = addExpense(payload);
      if (getApiBaseUrl()) {
        const session = await getAuthSession();
        if (session) {
          createExpenseOnBackend({
            clientMutationId: created.id,
            title: payload.title,
            amount: payload.amount,
            category: payload.category,
            date: payload.date,
            notes: payload.notes,
          }).catch(() => {
            // Local-first: already persisted in AsyncStorage even if offline
          });
        }
      }
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.dismiss();
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      <Stack.Screen
        options={{ title: isEditing ? "Edit Expense" : "Add Expense" }}
      />
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* Receipt Attachment + AI Scan */}
        <View style={styles.card}>
          <Text style={styles.label}>Receipt Photo (Optional)</Text>
          <View style={styles.row}>
            <Pressable
              style={styles.secondaryBtn}
              onPress={() => pickImage(true)}
            >
              <Ionicons name="camera-outline" size={18} color={COLORS.primary} />
              <Text style={styles.secondaryText}>Camera</Text>
            </Pressable>
            <Pressable
              style={styles.secondaryBtn}
              onPress={() => pickImage(false)}
            >
              <Ionicons name="images-outline" size={18} color={COLORS.primary} />
              <Text style={styles.secondaryText}>Gallery</Text>
            </Pressable>
          </View>

          {receiptUri ? (
            <>
              <Image
                source={{ uri: receiptUri }}
                style={styles.preview}
                contentFit="cover"
              />
              {receiptBase64 ? (
                <Pressable
                  style={[styles.aiBtn, scanning && styles.aiBtnDisabled]}
                  onPress={handleAIScan}
                  disabled={scanning}
                >
                  {scanning ? (
                    <ActivityIndicator color="#ffffff" size="small" />
                  ) : (
                    <Ionicons name="sparkles" size={18} color="#ffffff" />
                  )}
                  <Text style={styles.aiText}>
                    {scanning ? "Scanning with Gemini..." : "Auto-Fill with AI"}
                  </Text>
                </Pressable>
              ) : null}
            </>
          ) : null}
        </View>

        {/* Form Fields */}
        <View style={styles.card}>
          <Text style={styles.label}>Title / Merchant *</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Starbucks"
            placeholderTextColor={COLORS.muted}
          />
          {errors.title ? <Text style={styles.error}>{errors.title}</Text> : null}

          <Text style={styles.label}>Amount (₹) *</Text>
          <TextInput
            style={styles.input}
            value={amount}
            onChangeText={setAmount}
            placeholder="0.00"
            placeholderTextColor={COLORS.muted}
            keyboardType="decimal-pad"
          />
          {errors.amount ? (
            <Text style={styles.error}>{errors.amount}</Text>
          ) : null}

          <Text style={styles.label}>Category</Text>
          <View style={styles.chipsWrap}>
            {EXPENSE_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(cat)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
          <TextInput
            style={styles.input}
            value={date}
            onChangeText={setDate}
            placeholder="2026-12-14"
            placeholderTextColor={COLORS.muted}
          />

          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Items or context..."
            placeholderTextColor={COLORS.muted}
            multiline
            textAlignVertical="top"
          />
        </View>

        <Pressable style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveText}>
            {isEditing ? "Update Expense" : "Save Expense"}
          </Text>
        </Pressable>
      </ScrollView>

      <AuthPromptModal
        visible={authModalVisible}
        onClose={() => setAuthModalVisible(false)}
        onSuccess={() => {
          setAuthModalVisible(false);
          void runAIScan();
        }}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: 40 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: SPACING.lg,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  label: {
    fontSize: 13,
    fontFamily: FONTS.semiBold,
    color: COLORS.text,
  },
  row: { flexDirection: "row", gap: 10 },
  secondaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.primarySoft,
    paddingVertical: 10,
    borderRadius: 8,
  },
  secondaryText: {
    color: COLORS.primary,
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  preview: {
    width: "100%",
    height: 180,
    borderRadius: 10,
    backgroundColor: COLORS.border,
  },
  aiBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#0f172a",
    paddingVertical: 12,
    borderRadius: 10,
  },
  aiBtnDisabled: { opacity: 0.7 },
  aiText: {
    color: "#ffffff",
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: FONTS.regular,
    color: COLORS.text,
  },
  multiline: { minHeight: 72 },
  error: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    color: COLORS.danger,
  },
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: { fontSize: 13, fontFamily: FONTS.semiBold, color: COLORS.text },
  chipTextActive: { color: "#ffffff" },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  saveText: {
    color: "#ffffff",
    fontSize: 16,
    fontFamily: FONTS.bold,
  },
});
