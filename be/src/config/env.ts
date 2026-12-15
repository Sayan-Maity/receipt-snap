import "dotenv/config";
import { z } from "zod";

const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  JWT_SECRET: z
    .string()
    .min(16)
    .default("dev-only-jwt-secret-change-in-production-32chars"),
  CORS_ORIGIN: z.string().default("*"),
  DATABASE_URL: z.string().optional(),
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().optional(),
  AI_DAILY_SCAN_LIMIT: z.coerce.number().int().positive().default(25),
  S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().default("auto"),
  S3_ENDPOINT: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
});

export type AppEnv = z.infer<typeof EnvSchema>;

export function loadEnv(): AppEnv {
  const parsed = EnvSchema.parse(process.env);
  if (
    parsed.NODE_ENV === "production" &&
    parsed.JWT_SECRET.startsWith("dev-only")
  ) {
    throw new Error("JWT_SECRET must be set to a strong secret in production");
  }
  return parsed;
}
