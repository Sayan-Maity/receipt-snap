import { describe, expect, it } from "vitest";
import { buildApp } from "../app.js";
import type { AppEnv } from "../config/env.js";

const TEST_ENV: AppEnv = {
  PORT: 4000,
  NODE_ENV: "test",
  JWT_SECRET: "test-jwt-secret-with-more-than-32-chars",
  CORS_ORIGIN: "*",
  AI_DAILY_SCAN_LIMIT: 2,
  S3_REGION: "auto",
};

describe("ReceiptSnap Fastify API", () => {
  it("supports signup, refresh token rotation, and reuse revocation", async () => {
    const { app } = await buildApp({ env: TEST_ENV });

    const signup = await app.inject({
      method: "POST",
      url: "/api/v1/auth/signup",
      payload: { email: "sayan@example.com", password: "Password123!" },
    });
    expect(signup.statusCode).toBe(201);
    const sBody = signup.json();
    expect(sBody.accessToken).toBeTruthy();

    // Rotate refresh token
    const rotated = await app.inject({
      method: "POST",
      url: "/api/v1/auth/refresh",
      payload: { refreshToken: sBody.refreshToken },
    });
    expect(rotated.statusCode).toBe(200);
    const rBody = rotated.json();
    expect(rBody.refreshToken).not.toBe(sBody.refreshToken);

    // Replaying old refresh token triggers reuse revocation
    const replay = await app.inject({
      method: "POST",
      url: "/api/v1/auth/refresh",
      payload: { refreshToken: sBody.refreshToken },
    });
    expect(replay.statusCode).toBe(401);

    // New token was also revoked on reuse detection
    const afterRevoke = await app.inject({
      method: "POST",
      url: "/api/v1/auth/refresh",
      payload: { refreshToken: rBody.refreshToken },
    });
    expect(afterRevoke.statusCode).toBe(401);

    await app.close();
  });

  it("handles idempotent expense creation, cursor pagination, summary, and soft delete", async () => {
    const { app } = await buildApp({ env: TEST_ENV });

    const signup = await app.inject({
      method: "POST",
      url: "/api/v1/auth/signup",
      payload: { email: "ledger@example.com", password: "Password123!" },
    });
    const { accessToken } = signup.json();
    const auth = { authorization: `Bearer ${accessToken}` };

    // Idempotent retry with same clientMutationId returns same record
    const c1 = await app.inject({
      method: "POST",
      url: "/api/v1/expenses",
      headers: auth,
      payload: {
        clientMutationId: "mut-001",
        title: "Blue Tokai",
        amount: 245.5,
        category: "Food",
        date: "2026-12-14",
      },
    });
    const c1Retry = await app.inject({
      method: "POST",
      url: "/api/v1/expenses",
      headers: auth,
      payload: {
        clientMutationId: "mut-001",
        title: "Blue Tokai",
        amount: 245.5,
        category: "Food",
        date: "2026-12-14",
      },
    });
    expect(c1.statusCode).toBe(201);
    expect(c1Retry.json().id).toBe(c1.json().id);

    // Add second expense on earlier date
    const c2 = await app.inject({
      method: "POST",
      url: "/api/v1/expenses",
      headers: auth,
      payload: {
        title: "Metro Pass",
        amount: 500,
        category: "Travel",
        date: "2026-12-12",
      },
    });
    expect(c2.statusCode).toBe(201);

    // Cursor pagination (limit=1)
    const page1 = await app.inject({
      method: "GET",
      url: "/api/v1/expenses?limit=1",
      headers: auth,
    });
    expect(page1.statusCode).toBe(200);
    expect(page1.json().items).toHaveLength(1);
    expect(page1.json().items[0].title).toBe("Blue Tokai");
    expect(page1.json().nextCursor).toBeTruthy();

    const page2 = await app.inject({
      method: "GET",
      url: `/api/v1/expenses?limit=1&cursor=${page1.json().nextCursor}`,
      headers: auth,
    });
    expect(page2.json().items).toHaveLength(1);
    expect(page2.json().items[0].title).toBe("Metro Pass");
    expect(page2.json().nextCursor).toBeNull();

    // Summary
    const summary = await app.inject({
      method: "GET",
      url: "/api/v1/expenses/summary",
      headers: auth,
    });
    expect(summary.json().total).toBe(745.5);
    expect(summary.json().count).toBe(2);

    // Soft delete
    const del = await app.inject({
      method: "DELETE",
      url: `/api/v1/expenses/${c2.json().id}`,
      headers: auth,
    });
    expect(del.statusCode).toBe(204);

    const afterDel = await app.inject({
      method: "GET",
      url: "/api/v1/expenses/summary",
      headers: auth,
    });
    expect(afterDel.json().count).toBe(1);

    await app.close();
  });

  it("enforces daily AI scan quota per user", async () => {
    const { app } = await buildApp({
      env: TEST_ENV,
      scanner: async () => ({
        title: "Demo Store",
        amount: 99.5,
        category: "Shopping",
        date: "2026-12-14",
      }),
    });

    const signup = await app.inject({
      method: "POST",
      url: "/api/v1/auth/signup",
      payload: { email: "ai@example.com", password: "Password123!" },
    });
    const { accessToken } = signup.json();
    const auth = { authorization: `Bearer ${accessToken}` };
    const fakeImg = "a".repeat(64);

    const s1 = await app.inject({
      method: "POST",
      url: "/api/v1/ai/scan-receipt",
      headers: auth,
      payload: { base64Image: fakeImg, mimeType: "image/jpeg" },
    });
    expect(s1.statusCode).toBe(200);
    expect(s1.json().remainingDailyScans).toBe(1);

    const s2 = await app.inject({
      method: "POST",
      url: "/api/v1/ai/scan-receipt",
      headers: auth,
      payload: { base64Image: fakeImg, mimeType: "image/jpeg" },
    });
    expect(s2.statusCode).toBe(200);
    expect(s2.json().remainingDailyScans).toBe(0);

    // 3rd call exceeds AI_DAILY_SCAN_LIMIT=2
    const s3 = await app.inject({
      method: "POST",
      url: "/api/v1/ai/scan-receipt",
      headers: auth,
      payload: { base64Image: fakeImg, mimeType: "image/jpeg" },
    });
    expect(s3.statusCode).toBe(429);

    await app.close();
  });

  it("serves /privacy policy and permanently deletes user account via DELETE /api/v1/auth/account", async () => {
    const { app } = await buildApp({ env: TEST_ENV });

    const privacy = await app.inject({ method: "GET", url: "/privacy" });
    expect(privacy.statusCode).toBe(200);
    expect(privacy.headers["content-type"]).toContain("text/html");
    expect(privacy.body).toContain("Delete Account");

    const signup = await app.inject({
      method: "POST",
      url: "/api/v1/auth/signup",
      payload: { email: "delete-me@example.com", password: "Password123!" },
    });
    expect(signup.statusCode).toBe(201);
    const { accessToken } = signup.json();

    const del = await app.inject({
      method: "DELETE",
      url: "/api/v1/auth/account",
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(del.statusCode).toBe(204);

    const loginAfter = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "delete-me@example.com", password: "Password123!" },
    });
    expect(loginAfter.statusCode).toBe(401);

    await app.close();
  });
});
