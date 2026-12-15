import { COLORS, FONTS, SPACING } from "@/constants/theme";
import {
  authenticateWithApi,
  getApiBaseUrl,
  logoutFromApi,
} from "@/services/apiClient";
import {
  deleteGeminiApiKey,
  getAuthSession,
  getGeminiApiKey,
  setGeminiApiKey,
} from "@/services/secrets";
import { useExpenseStore } from "@/store/useExpenseStore";
import * as Haptics from "expo-haptics";
import * as LocalAuthentication from "expo-local-authentication";
import { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

export default function SettingsScreen() {
  const biometricLockEnabled = useExpenseStore((s) => s.biometricLockEnabled);
  const setBiometricEnabledState = useExpenseStore(
    (s) => s.setBiometricEnabledState
  );
  const clearAll = useExpenseStore((s) => s.clearAll);
  const seedDemoExpenses = useExpenseStore((s) => s.seedDemoExpenses);

  const [apiKeyInput, setApiKeyInput] = useState("");
  const [hasSavedKey, setHasSavedKey] = useState(false);

  const apiBaseUrl = getApiBaseUrl();
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    getGeminiApiKey().then((val) => {
      if (val) setHasSavedKey(true);
    });
    getAuthSession().then((session) => {
      if (session) setAccountEmail(session.email);
    });
  }, []);

  const handleAuth = async (mode: "login" | "signup") => {
    if (!emailInput.trim() || passwordInput.length < 8) {
      Alert.alert(
        "Invalid Input",
        "Enter a valid email and at least 8 character password."
      );
      return;
    }
    setAuthLoading(true);
    try {
      const session = await authenticateWithApi(
        mode,
        emailInput.trim(),
        passwordInput
      );
      setAccountEmail(session.email);
      setPasswordInput("");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      Alert.alert(
        "Auth Failed",
        err instanceof Error ? err.message : "Could not sign in"
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await logoutFromApi();
    setAccountEmail(null);
    Haptics.selectionAsync();
  };

  const handleSaveKey = async () => {
    if (!apiKeyInput.trim()) {
      Alert.alert("Empty Key", "Paste your free Google AI Studio Gemini key.");
      return;
    }
    await setGeminiApiKey(apiKeyInput);
    setHasSavedKey(true);
    setApiKeyInput("");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Saved", "Gemini API key saved in SecureStore.");
  };

  const handleRemoveKey = async () => {
    await deleteGeminiApiKey();
    setHasSavedKey(false);
    Alert.alert("Removed", "Stored API key deleted from SecureStore.");
  };

  const handleToggleBiometrics = async (next: boolean) => {
    if (next) {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      if (!hasHardware) {
        Alert.alert(
          "Unsupported",
          "Biometric hardware is not available on this device."
        );
        return;
      }
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: "Confirm biometrics to enable app lock",
      });
      if (!res.success) return;
    }
    setBiometricEnabledState(next);
    Haptics.selectionAsync();
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Custom Fastify Backend Account */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Cloud Backend (Fastify API)</Text>
        <Text style={styles.meta}>
          {apiBaseUrl
            ? `Connected endpoint: ${apiBaseUrl}`
            : "Set EXPO_PUBLIC_API_URL to enable cloud sync & server-proxied AI."}
        </Text>
        {accountEmail ? (
          <>
            <Text style={styles.status}>Signed in as {accountEmail}</Text>
            <Pressable style={styles.dangerBtn} onPress={handleLogout}>
              <Text style={styles.dangerText}>Sign Out</Text>
            </Pressable>
          </>
        ) : apiBaseUrl ? (
          <>
            <TextInput
              style={styles.input}
              value={emailInput}
              onChangeText={setEmailInput}
              placeholder="Email"
              placeholderTextColor={COLORS.muted}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <TextInput
              style={styles.input}
              value={passwordInput}
              onChangeText={setPasswordInput}
              placeholder="Password (min 8 chars)"
              placeholderTextColor={COLORS.muted}
              secureTextEntry
            />
            <View style={styles.row}>
              <Pressable
                style={styles.primaryBtn}
                onPress={() => handleAuth("login")}
                disabled={authLoading}
              >
                <Text style={styles.primaryText}>Sign In</Text>
              </Pressable>
              <Pressable
                style={styles.secondaryBtn}
                onPress={() => handleAuth("signup")}
                disabled={authLoading}
              >
                <Text style={styles.secondaryText}>Sign Up</Text>
              </Pressable>
            </View>
          </>
        ) : null}
      </View>

      {/* AI Key in SecureStore */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>AI Receipt Scanner (Vercel AI SDK)</Text>
        <Text style={styles.meta}>
          Uses free-tier Gemini 3.5 Flash-Lite via @ai-sdk/google. Your key is
          stored encrypted in SecureStore (Keychain / Keystore).
        </Text>
        <Text style={styles.status}>
          Key status: {hasSavedKey ? "Saved in SecureStore" : "Not set"}
        </Text>
        <TextInput
          style={styles.input}
          value={apiKeyInput}
          onChangeText={setApiKeyInput}
          placeholder="Paste AIza... Google AI Studio key"
          placeholderTextColor={COLORS.muted}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
        />
        <View style={styles.row}>
          <Pressable style={styles.primaryBtn} onPress={handleSaveKey}>
            <Text style={styles.primaryText}>Save Key</Text>
          </Pressable>
          {hasSavedKey ? (
            <Pressable style={styles.dangerBtn} onPress={handleRemoveKey}>
              <Text style={styles.dangerText}>Remove</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Biometric Lock */}
      <View style={styles.card}>
        <View style={styles.switchRow}>
          <View style={styles.switchBody}>
            <Text style={styles.cardTitle}>Biometric App Lock</Text>
            <Text style={styles.meta}>
              Require fingerprint / Face ID on launch &amp; after backgrounding.
            </Text>
          </View>
          <Switch
            value={biometricLockEnabled}
            onValueChange={handleToggleBiometrics}
            trackColor={{ false: "#cbd5e1", true: "#93c5fd" }}
            thumbColor={biometricLockEnabled ? COLORS.primary : "#f8fafc"}
          />
        </View>
      </View>

      {/* Data Controls */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Data Management</Text>
        <View style={styles.row}>
          <Pressable
            style={styles.secondaryBtn}
            onPress={() => {
              seedDemoExpenses();
              Haptics.selectionAsync();
            }}
          >
            <Text style={styles.secondaryText}>Load Sample Data</Text>
          </Pressable>
          <Pressable
            style={styles.dangerBtn}
            onPress={() =>
              Alert.alert("Clear All?", "Delete every logged expense?", [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Clear",
                  style: "destructive",
                  onPress: () => clearAll(),
                },
              ])
            }
          >
            <Text style={styles.dangerText}>Clear All</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  meta: {
    fontSize: 13,
    fontFamily: FONTS.regular,
    color: COLORS.muted,
    lineHeight: 19,
  },
  status: {
    fontSize: 13,
    fontFamily: FONTS.semiBold,
    color: COLORS.primary,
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
  },
  primaryText: {
    color: "#ffffff",
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  secondaryBtn: {
    backgroundColor: COLORS.primarySoft,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  secondaryText: {
    color: COLORS.primary,
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  dangerBtn: {
    backgroundColor: COLORS.dangerSoft,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  dangerText: {
    color: COLORS.danger,
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  switchBody: {
    flex: 1,
    gap: 4,
  },
});
