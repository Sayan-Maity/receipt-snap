import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import type { AppEnv } from "../config/env.js";
import type { DataStore } from "../repositories/store.js";
import {
  ReceiptScanOutputSchema,
  type AiScannerFn,
} from "../services/aiScanner.js";
import { createReceiptPresignedUpload } from "../services/uploads.js";

const ScanBodySchema = z.object({
  base64Image: z.string().min(32).max(4_000_000),
  mimeType: z
    .enum(["image/jpeg", "image/png", "image/webp"])
    .default("image/jpeg"),
});

const PresignBodySchema = z.object({
  contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
});

export async function registerAiAndUploadRoutes(
  app: FastifyInstance,
  store: DataStore,
  env: AppEnv,
  scanner: AiScannerFn
) {
  const r = app.withTypeProvider<ZodTypeProvider>();

  r.post(
    "/api/v1/ai/scan-receipt",
    {
      preHandler: [app.authenticate],
      config: { rateLimit: { max: 15, timeWindow: "1 minute" } },
      schema: {
        tags: ["AI"],
        body: ScanBodySchema,
        response: {
          200: z.object({
            extracted: ReceiptScanOutputSchema,
            remainingDailyScans: z.number(),
          }),
          429: z.object({ error: z.string() }),
          503: z.object({ error: z.string() }),
        },
      },
    },
    async (req, reply) => {
      const dayKey = new Date().toISOString().slice(0, 10);
      const quota = await store.consumeAiScanQuota(
        req.user.sub,
        dayKey,
        env.AI_DAILY_SCAN_LIMIT
      );
      if (!quota.allowed) {
        return reply.code(429).send({
          error: `Daily AI scan limit (${env.AI_DAILY_SCAN_LIMIT}) reached`,
        });
      }

      try {
        const extracted = await scanner(
          req.body.base64Image,
          req.body.mimeType
        );
        return {
          extracted,
          remainingDailyScans: quota.remaining,
        };
      } catch (err) {
        return reply.code(503).send({
          error:
            err instanceof Error ? err.message : "AI scanning unavailable",
        });
      }
    }
  );

  r.post(
    "/api/v1/uploads/presign",
    {
      preHandler: [app.authenticate],
      config: { rateLimit: { max: 30, timeWindow: "1 minute" } },
      schema: {
        tags: ["Uploads"],
        body: PresignBodySchema,
        response: {
          200: z.object({
            uploadUrl: z.string().nullable(),
            objectKey: z.string(),
            configured: z.boolean(),
          }),
        },
      },
    },
    async (req) => {
      return createReceiptPresignedUpload(
        env,
        req.user.sub,
        req.body.contentType
      );
    }
  );
}
