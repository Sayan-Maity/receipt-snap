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
    privacy: "/privacy",
  }));

  app.get("/privacy", async (_req, reply) => {
    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>ReceiptSnap Privacy Policy</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; max-width: 720px; margin: 40px auto; padding: 0 20px; line-height: 1.6; color: #0f172a; }
    h1, h2 { color: #0a6ff8; }
    code { background: #f1f5f9; padding: 2px 6px; border-radius: 4px; }
  </style>
</head>
<body>
  <h1>ReceiptSnap Privacy Policy</h1>
  <p>Last updated: December 15, 2026</p>
  <p>ReceiptSnap ("we", "our") is an expense tracker and receipt scanner app developed by Sayan Maity.</p>
  <h2>1. Data We Collect</h2>
  <ul>
    <li><strong>Account Information:</strong> Email address and hashed password when you optionally create a cloud account.</li>
    <li><strong>Expense Entries:</strong> Titles, amounts, categories, dates, and optional notes you save to your account.</li>
    <li><strong>Receipt Photos:</strong> Photos you capture or upload are stored locally on your device. When you tap <em>Auto-Fill with AI</em>, the image is sent encrypted over HTTPS to our API and Google Gemini purely to extract expense fields and is not retained on our server afterward.</li>
  </ul>
  <h2>2. How We Use &amp; Protect Data</h2>
  <p>We use your data solely to provide expense tracking, cloud backup, and AI receipt scanning. We do not sell your data or serve third-party ads. All API traffic uses HTTPS/TLS.</p>
  <h2>3. Account &amp; Data Deletion</h2>
  <p>You can permanently delete your account and all associated cloud data directly inside the app under <strong>Settings &rarr; Cloud Account &rarr; Delete Account</strong>. Deleting your account immediately removes your user record, sessions, and synced expenses from our database.</p>
  <h2>4. Contact</h2>
  <p>Questions or deletion requests: <a href="mailto:sayancr777@gmail.com">sayancr777@gmail.com</a></p>
</body>
</html>`;
    return reply.type("text/html; charset=utf-8").send(html);
  });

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
