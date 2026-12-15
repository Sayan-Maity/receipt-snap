import * as SecureStore from "expo-secure-store";

const GEMINI_KEY = "receipt_snap_gemini_api_key";
const BIOMETRIC_LOCK_KEY = "receipt_snap_biometric_lock";
const ACCESS_TOKEN_KEY = "receipt_snap_access_token";
const REFRESH_TOKEN_KEY = "receipt_snap_refresh_token";
const USER_EMAIL_KEY = "receipt_snap_user_email";

export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  email: string;
};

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

export async function saveAuthSession(session: AuthSession): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_TOKEN_KEY, session.accessToken),
    SecureStore.setItemAsync(REFRESH_TOKEN_KEY, session.refreshToken),
    SecureStore.setItemAsync(USER_EMAIL_KEY, session.email),
  ]);
}

export async function getAuthSession(): Promise<AuthSession | null> {
  const [accessToken, refreshToken, email] = await Promise.all([
    SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
    SecureStore.getItemAsync(USER_EMAIL_KEY),
  ]);
  if (!accessToken || !refreshToken || !email) return null;
  return { accessToken, refreshToken, email };
}

export async function clearAuthSession(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    SecureStore.deleteItemAsync(USER_EMAIL_KEY),
  ]);
}
