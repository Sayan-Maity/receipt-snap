import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "node:crypto";
import type { AppEnv } from "../config/env.js";

export type PresignResult = {
  uploadUrl: string | null;
  objectKey: string;
  configured: boolean;
};

export async function createReceiptPresignedUpload(
  env: AppEnv,
  userId: string,
  contentType: string
): Promise<PresignResult> {
  const ext = contentType === "image/png" ? "png" : "jpg";
  const objectKey = `receipts/${userId}/${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;

  if (!env.S3_BUCKET || !env.S3_ACCESS_KEY_ID || !env.S3_SECRET_ACCESS_KEY) {
    return {
      uploadUrl: null,
      objectKey,
      configured: false,
    };
  }

  const client = new S3Client({
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT || undefined,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    },
  });

  const command = new PutObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: objectKey,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn: 180 });
  return { uploadUrl, objectKey, configured: true };
}
