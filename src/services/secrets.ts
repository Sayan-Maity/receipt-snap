import * as SecureStore from "expo-secure-store";

const GEMINI_KEY = "receipt_snap_gemini_api_key";
const BIOMETRIC_LOCK_KEY = "receipt_snap_biometric_lock";

export async function getGeminiApiKey(): Promise<string | null> {
  return SecureStore.getItemAsync(GEMINI_KEY);
}

export async function setGeminiApiKey(apiKey: string): Promise<void> {
  await SecureStore.setItemAsync(GEMINI_KEY, apiKey.trim());
}

export async function deleteGeminiApiKey(): Promise<void> {
  await SecureStore.deleteItemAsync(GEMINI_KEY);
}

export async function getBiometricLockEnabled(): Promise<boolean> {
  const raw = await SecureStore.getItemAsync(BIOMETRIC_LOCK_KEY);
  return raw === "true";
}

export async function setBiometricLockEnabled(enabled: boolean): Promise<void> {
  await SecureStore.setItemAsync(BIOMETRIC_LOCK_KEY, enabled ? "true" : "false");
}
