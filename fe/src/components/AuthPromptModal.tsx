import { COLORS, FONTS, SPACING } from "@/constants/theme";
import { authenticateWithApi } from "@/services/apiClient";
import type { AuthSession } from "@/services/secrets";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

type AuthFormProps = {
  onSuccess: (session: AuthSession) => void;
};

/**
 * Reusable Sign In / Sign Up form shared by Settings and the inline AI scan prompt.
 */
export function AuthForm({ onSuccess }: AuthFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (mode: "login" | "signup") => {
    if (!email.trim() || password.length < 8) {
      Alert.alert(
        "Invalid Input",
        "Enter a valid email and at least an 8-character password."
      );
      return;
    }

    setLoading(true);
    try {
      const session = await authenticateWithApi(
        mode,
        email.trim(),
        password
      );
      setPassword("");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onSuccess(session);
    } catch (err) {
      Alert.alert(
        "Authentication Failed",
        err instanceof Error ? err.message : "Could not sign in"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.form}>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        placeholderTextColor={COLORS.muted}
        autoCapitalize="none"
        keyboardType="email-address"
        editable={!loading}
      />
      <TextInput
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        placeholder="Password (min 8 chars)"
        placeholderTextColor={COLORS.muted}
        secureTextEntry
        editable={!loading}
      />
      <View style={styles.row}>
        <Pressable
          style={[styles.primaryBtn, loading && styles.disabled]}
          onPress={() => submit("login")}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Text style={styles.primaryText}>Sign In</Text>
          )}
        </Pressable>
        <Pressable
          style={[styles.secondaryBtn, loading && styles.disabled]}
          onPress={() => submit("signup")}
          disabled={loading}
        >
          <Text style={styles.secondaryText}>Sign Up</Text>
        </Pressable>
      </View>
    </View>
  );
}

type AuthPromptModalProps = {
  visible: boolean;
  onClose: () => void;
  onSuccess: (session: AuthSession) => void;
};

/**
 * Just-in-time auth sheet shown when an unauthenticated user triggers AI scanning.
 */
export function AuthPromptModal({
  visible,
  onClose,
  onSuccess,
}: AuthPromptModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Sign in to Scan Receipts</Text>
          <Text style={styles.modalMeta}>
            Create a free account or sign in to extract receipt details with AI
            and back up expenses to the cloud.
          </Text>
          <AuthForm onSuccess={onSuccess} />
          <Pressable style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelText}>Not Now</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: SPACING.sm,
  },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: COLORS.text,
  },
  row: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    minWidth: 88,
    alignItems: "center",
  },
  primaryText: {
    color: "#ffffff",
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  secondaryBtn: {
    backgroundColor: COLORS.primarySoft,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: "center",
  },
  secondaryText: {
    color: COLORS.primary,
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  disabled: {
    opacity: 0.6,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "center",
    padding: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: SPACING.lg,
    gap: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  modalMeta: {
    fontSize: 13,
    fontFamily: FONTS.regular,
    color: COLORS.muted,
    lineHeight: 19,
  },
  cancelBtn: {
    alignSelf: "center",
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  cancelText: {
    color: COLORS.muted,
    fontFamily: FONTS.semiBold,
    fontSize: 13,
  },
});
