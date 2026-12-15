import { COLORS, FONTS, SPACING } from "@/constants/theme";
import { useExpenseStore } from "@/store/useExpenseStore";
import { Ionicons } from "@expo/vector-icons";
import * as LocalAuthentication from "expo-local-authentication";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AppState, Pressable, StyleSheet, Text, View } from "react-native";

export function BiometricGate({ children }: { children: ReactNode }) {
  const lockEnabled = useExpenseStore((s) => s.biometricLockEnabled);
  const [unlocked, setUnlocked] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const appState = useRef(AppState.currentState);
  const initialized = useRef(false);

  const authenticate = useCallback(async () => {
    setError(null);
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: "Unlock ReceiptSnap",
      fallbackLabel: "Use Device Passcode",
      disableDeviceFallback: false,
    });
    if (result.success) {
      setUnlocked(true);
    } else {
      setError("Authentication required to access your expenses");
    }
  }, []);

  // Lock on initial mount only if biometric lock is enabled
  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      if (lockEnabled) {
        setUnlocked(false);
        authenticate();
      }
    }
  }, [lockEnabled, authenticate]);

  // Auto-lock when moving to background (ignore "inactive" to avoid iOS prompt loop)
  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      if (
        lockEnabled &&
        appState.current === "active" &&
        nextState === "background"
      ) {
        setUnlocked(false);
      }
      appState.current = nextState;
    });
    return () => sub.remove();
  }, [lockEnabled]);

  if (lockEnabled && !unlocked) {
    return (
      <View style={styles.container}>
        <View style={styles.iconWrap}>
          <Ionicons name="lock-closed" size={32} color={COLORS.primary} />
        </View>
        <Text style={styles.title}>ReceiptSnap Locked</Text>
        <Text style={styles.subtitle}>
          Verify your fingerprint or Face ID to view your logged receipts.
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable style={styles.button} onPress={authenticate}>
          <Text style={styles.buttonText}>Unlock with Biometrics</Text>
        </Pressable>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: "center",
    alignItems: "center",
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  iconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 22,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: COLORS.muted,
    textAlign: "center",
    lineHeight: 20,
  },
  error: {
    fontSize: 13,
    fontFamily: FONTS.semiBold,
    color: COLORS.danger,
    textAlign: "center",
  },
  button: {
    marginTop: SPACING.sm,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 10,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 15,
    fontFamily: FONTS.semiBold,
  },
});
