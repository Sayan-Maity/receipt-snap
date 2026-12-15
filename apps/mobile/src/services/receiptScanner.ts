import {
  getApiBaseUrl,
  scanReceiptViaBackend,
} from "@/services/apiClient";
import { getAuthSession, getGeminiApiKey } from "@/services/secrets";
import {
  ReceiptExtractionSchema,
  type ReceiptExtraction,
} from "@/types/expense";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateObject } from "ai";

export async function scanReceiptWithAI(
  base64Image: string,
  mimeType = "image/jpeg"
): Promise<ReceiptExtraction> {
  // Prefer secure server proxy when backend URL + auth session exist
  if (getApiBaseUrl()) {
    const session = await getAuthSession();
    if (session) {
      return scanReceiptViaBackend(base64Image, mimeType);
    }
  }

  // Fallback for standalone/offline BYOK mode
  const storedKey = await getGeminiApiKey();
  const apiKey = storedKey || process.env.EXPO_PUBLIC_GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error(
      "Sign in to the backend in Settings, or add a free Gemini API key in Settings."
    );
  }

  const google = createGoogleGenerativeAI({ apiKey });
  const today = new Date().toISOString().slice(0, 10);

  const { object } = await generateObject({
    model: google("gemini-3.5-flash-lite"),
    schema: ReceiptExtractionSchema,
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
}
