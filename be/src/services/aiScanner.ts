import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateObject } from "ai";
import { z } from "zod";
import { EXPENSE_CATEGORIES } from "../db/schema.js";

export const ReceiptScanOutputSchema = z.object({
  title: z.string().min(1),
  amount: z.number().nonnegative(),
  category: z.enum(EXPENSE_CATEGORIES),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().optional(),
});

export type ReceiptScanOutput = z.infer<typeof ReceiptScanOutputSchema>;

export type AiScannerFn = (
  base64Image: string,
  mimeType: string
) => Promise<ReceiptScanOutput>;

export function createGeminiScanner(apiKey?: string): AiScannerFn {
  return async (base64Image: string, mimeType: string) => {
    if (!apiKey) {
      throw new Error("Server Gemini API key is not configured");
    }

    const google = createGoogleGenerativeAI({ apiKey });
    const today = new Date().toISOString().slice(0, 10);

    const { object } = await generateObject({
      model: google("gemini-3.5-flash-lite"),
      schema: ReceiptScanOutputSchema,
      abortSignal: AbortSignal.timeout(15_000),
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Extract the merchant name as title, final total paid as amount, best category, date in YYYY-MM-DD (default ${today} if missing), and short item notes from this receipt.`,
            },
            {
              type: "image",
              image: base64Image,
              mediaType: mimeType,
            },
          ],
        },
      ],
    });

    return object;
  };
}
