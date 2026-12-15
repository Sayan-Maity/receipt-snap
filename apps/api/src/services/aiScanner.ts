import { createGoogleGenerativeAI } from "@ai-sdk/google";
import {
  ReceiptExtractionSchema,
  type ReceiptExtraction,
} from "@receipt-snap/contracts";
import { generateObject } from "ai";

export const ReceiptScanOutputSchema = ReceiptExtractionSchema;
export type ReceiptScanOutput = ReceiptExtraction;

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
