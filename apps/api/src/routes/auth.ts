import bcrypt from "bcryptjs";
import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import crypto from "node:crypto";
import { z } from "zod";
import type { DataStore } from "../repositories/store.js";

const AuthCredentialsSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
});

const RefreshBodySchema = z.object({
  refreshToken: z.string().min(20),
});

const AuthResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    email: z.string(),
  }),
  accessToken: z.string(),
  refreshToken: z.string(),
});

const ErrorSchema = z.object({
  error: z.string(),
});

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

async function issueSession(
  app: FastifyInstance,
  store: DataStore,
  user: { id: string; email: string }
) {
  const accessToken = app.jwt.sign(
    { sub: user.id, email: user.email },
    { expiresIn: "15m" }
  );
  const refreshToken = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await store.saveRefreshToken(user.id, hashToken(refreshToken), expiresAt);

  return {
    user: { id: user.id, email: user.email },
    accessToken,
    refreshToken,
  };
}

export async function registerAuthRoutes(
  app: FastifyInstance,
  store: DataStore
) {
  const r = app.withTypeProvider<ZodTypeProvider>();

  r.post(
    "/api/v1/auth/signup",
    {
      config: { rateLimit: { max: 20, timeWindow: "15 minutes" } },
      schema: {
        tags: ["Auth"],
        body: AuthCredentialsSchema,
        response: {
          201: AuthResponseSchema,
          409: ErrorSchema,
        },
      },
    },
    async (req, reply) => {
      const existing = await store.findUserByEmail(req.body.email);
      if (existing) {
        return reply.code(409).send({ error: "Email already registered" });
      }
      const passwordHash = await bcrypt.hash(req.body.password, 10);
      const user = await store.createUser(req.body.email, passwordHash);
      const session = await issueSession(app, store, user);
      return reply.code(201).send(session);
    }
  );

  r.post(
    "/api/v1/auth/login",
    {
      config: { rateLimit: { max: 30, timeWindow: "15 minutes" } },
      schema: {
        tags: ["Auth"],
        body: AuthCredentialsSchema,
        response: {
          200: AuthResponseSchema,
          401: ErrorSchema,
        },
      },
    },
    async (req, reply) => {
      const user = await store.findUserByEmail(req.body.email);
      if (!user) {
        return reply.code(401).send({ error: "Invalid email or password" });
      }
      const valid = await bcrypt.compare(req.body.password, user.passwordHash);
      if (!valid) {
        return reply.code(401).send({ error: "Invalid email or password" });
      }
      const session = await issueSession(app, store, user);
      return reply.code(200).send(session);
    }
  );

  r.post(
    "/api/v1/auth/refresh",
    {
      config: { rateLimit: { max: 60, timeWindow: "15 minutes" } },
      schema: {
        tags: ["Auth"],
        body: RefreshBodySchema,
        response: {
          200: AuthResponseSchema,
          401: ErrorSchema,
        },
      },
    },
    async (req, reply) => {
      const hashed = hashToken(req.body.refreshToken);
      const record = await store.findRefreshToken(hashed);

      if (!record) {
        return reply.code(401).send({ error: "Invalid refresh token" });
      }

      // Reuse detection: if a revoked token is replayed, revoke all sessions
      if (record.revokedAt) {
        await store.revokeAllUserRefreshTokens(record.userId);
        return reply
          .code(401)
          .send({ error: "Refresh token reused; all sessions revoked" });
      }

      if (record.expiresAt.getTime() < Date.now()) {
        return reply.code(401).send({ error: "Refresh token expired" });
      }

      const user = await store.findUserById(record.userId);
      if (!user) {
        return reply.code(401).send({ error: "User not found" });
      }

      await store.revokeRefreshToken(hashed);
      const session = await issueSession(app, store, user);
      return reply.code(200).send(session);
    }
  );

  r.post(
    "/api/v1/auth/logout",
    {
      schema: {
        tags: ["Auth"],
        body: RefreshBodySchema,
        response: {
          204: z.undefined(),
        },
      },
    },
    async (req, reply) => {
      await store.revokeRefreshToken(hashToken(req.body.refreshToken));
      return reply.code(204).send(undefined);
    }
  );

  r.delete(
    "/api/v1/auth/account",
    {
      preHandler: [app.authenticate],
      schema: {
        tags: ["Auth"],
        response: {
          204: z.undefined(),
          404: ErrorSchema,
        },
      },
    },
    async (req, reply) => {
      const deleted = await store.deleteUser(req.user.sub);
      if (!deleted) {
        return reply.code(404).send({ error: "User not found" });
      }
      return reply.code(204).send(undefined);
    }
  );
}
