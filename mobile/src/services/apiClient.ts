import {
  clearAuthSession,
  getAuthSession,
  saveAuthSession,
  type AuthSession,
} from "@/services/secrets";
import type { ExpenseCategory, ReceiptExtraction } from "@/types/expense";

export function getApiBaseUrl(): string | null {
  const raw = process.env.EXPO_PUBLIC_API_URL?.trim();
  return raw ? raw.replace(/\/+$/, "") : null;
}

// Single-flight refresh lock prevents parallel 401s from replaying a revoked refresh token
let refreshPromise: Promise<AuthSession | null> | null = null;

// Shared timeout allows Render Free cold-starts (~30-50s) to wake without failing prematurely
const REQUEST_TIMEOUT_MS = 50_000;

async function refreshAccessToken(): Promise<AuthSession | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const baseUrl = getApiBaseUrl();
    const session = await getAuthSession();
    if (!baseUrl || !session) return null;

    const res = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!res.ok) {
      await clearAuthSession();
      return null;
    }

    const data: {
      accessToken: string;
      refreshToken: string;
      user: { email: string };
    } = await res.json();

    const next: AuthSession = {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      email: data.user.email,
    };
    await saveAuthSession(next);
    return next;
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

export async function apiFetch(
  path: string,
  init: RequestInit = {},
  retryOnAuth = true
): Promise<Response> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error("EXPO_PUBLIC_API_URL is not configured");
  }

  const session = await getAuthSession();
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  if (session?.accessToken) {
    headers.set("Authorization", `Bearer ${session.accessToken}`);
  }

  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers,
    signal: init.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (res.status === 401 && retryOnAuth && session?.refreshToken) {
    const renewed = await refreshAccessToken();
    if (renewed) {
      return apiFetch(path, init, false);
    }
  }

  return res;
}

export async function authenticateWithApi(
  mode: "login" | "signup",
  email: string,
  password: string
): Promise<AuthSession> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error("Backend URL (EXPO_PUBLIC_API_URL) is not configured.");
  }

  const res = await fetch(`${baseUrl}/api/v1/auth/${mode}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error ?? "Authentication failed");
  }

  const session: AuthSession = {
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    email: data.user.email,
  };
  await saveAuthSession(session);
  return session;
}

export async function logoutFromApi(): Promise<void> {
  const baseUrl = getApiBaseUrl();
  const session = await getAuthSession();
  if (baseUrl && session) {
    await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    }).catch(() => {});
  }
  await clearAuthSession();
}

export async function deleteAccountFromApi(): Promise<void> {
  const res = await apiFetch("/api/v1/auth/account", {
    method: "DELETE",
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "Failed to delete account");
  }
  await clearAuthSession();
}

export async function scanReceiptViaBackend(
  base64Image: string,
  mimeType: string
): Promise<ReceiptExtraction> {
  const res = await apiFetch("/api/v1/ai/scan-receipt", {
    method: "POST",
    body: JSON.stringify({ base64Image, mimeType }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error ?? "Backend AI scan failed");
  }
  return data.extracted as ReceiptExtraction;
}

export async function createExpenseOnBackend(input: {
  clientMutationId: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  date: string;
  notes?: string;
}) {
  const res = await apiFetch("/api/v1/expenses", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "Failed to sync expense");
  }
  return res.json();
}
