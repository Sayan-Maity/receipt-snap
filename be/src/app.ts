import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import jwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import Fastify, {
  type FastifyInstance,
  type FastifyReply,
  type FastifyRequest,
} from "fastify";
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
} from "fastify-type-provider-zod";
import type { AppEnv } from "./config/env.js";
import { createDb } from "./db/client.js";
import {
  InMemoryStore,
  PostgresStore,
  type DataStore,
} from "./repositories/store.js";
import { registerAiAndUploadRoutes } from "./routes/ai.js";
import { registerAuthRoutes } from "./routes/auth.js";
import { registerExpenseRoutes } from "./routes/expenses.js";
import { createGeminiScanner, type AiScannerFn } from "./services/aiScanner.js";

declare module "fastify" {
  interface FastifyInstance {
    authenticate: (
      request: FastifyRequest,
      reply: FastifyReply
    ) => Promise<void>;
  }
}

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: { sub: string; email: string };
    user: { sub: string; email: string };
  }
}

export type BuildAppOptions = {
  env: AppEnv;
  store?: DataStore;
  scanner?: AiScannerFn;
  logger?: boolean;
};

export async function buildApp(
  opts: BuildAppOptions
): Promise<{ app: FastifyInstance; store: DataStore }> {
  const { env } = opts;
  const app = Fastify({
    logger: opts.logger ?? env.NODE_ENV !== "test",
    bodyLimit: 4 * 1024 * 1024, // 4 MB cap for base64 receipt scans
    trustProxy: true,
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  let store: DataStore;
  if (opts.store) {
    store = opts.store;
  } else if (env.DATABASE_URL) {
    const { db, pool } = createDb(env.DATABASE_URL);
    store = new PostgresStore(db, () => pool.end());
  } else {
    store = new InMemoryStore();
  }

  await app.register(helmet);
  await app.register(cors, {
    origin: env.CORS_ORIGIN === "*" ? true : env.CORS_ORIGIN.split(","),
  });
  await app.register(rateLimit, {
    max: 120,
    timeWindow: "1 minute",
  });
  await app.register(jwt, {
    secret: env.JWT_SECRET,
  });

  app.decorate(
    "authenticate",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        await request.jwtVerify();
      } catch {
        return reply.code(401).send({ error: "Unauthorized" });
      }
    }
  );

  await app.register(swagger, {
    openapi: {
      info: {
        title: "ReceiptSnap API",
        version: "1.0.0",
        description:
          "Scalable Fastify + Postgres + Vercel AI SDK backend for Mobile, Web, and Desktop clients.",
      },
      components: {
        securitySchemes: {
          bearerAuth: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT",
          },
        },
      },
    },
    transform: jsonSchemaTransform,
  });

  await app.register(swaggerUi, {
    routePrefix: "/docs",
  });

  app.get("/", async () => ({
    service: "receipt-snap-api",
    status: "ok",
    mode: env.DATABASE_URL ? "postgres" : "memory",
    health: "/healthz",
    ready: "/readyz",
    docs: "/docs",
  }));

  app.get("/healthz", async () => ({
    status: "ok",
    mode: env.DATABASE_URL ? "postgres" : "memory",
  }));

  app.get("/readyz", async (_req, reply) => {
    try {
      await store.ping();
      return { ready: true };
    } catch {
      return reply.code(503).send({ ready: false });
    }
  });

  const scanner =
    opts.scanner ?? createGeminiScanner(env.GOOGLE_GENERATIVE_AI_API_KEY);

  await registerAuthRoutes(app, store);
  await registerExpenseRoutes(app, store);
  await registerAiAndUploadRoutes(app, store, env, scanner);

  app.addHook("onClose", async () => {
    await store.close();
  });

  return { app, store };
}
