// The Gemini client, behind a one-method interface so tests and the handler never see the SDK. The key
// is read server-side from APP_GEMINI_API_KEY (GEMINI_API_KEY is a reserved sandbox name) and is never
// sent to the browser or logged.
import { GoogleGenAI } from "@google/genai";
import { RESPONSE_SCHEMA } from "./prompt.ts";

export type Turn = { role: "user" | "assistant"; text: string };
type ModelRequest = { system: string; turns: Turn[]; signal: AbortSignal };
export interface ModelClient {
  /** Returns the model's raw JSON text. Throws on transport errors or abort. */
  generate(request: ModelRequest): Promise<string>;
}

export const DEFAULT_MODEL = "gemini-2.5-flash";
const MAX_OUTPUT_TOKENS = 700;
const TEMPERATURE = 0.2;

export function createGeminiClient(apiKey: string, model = DEFAULT_MODEL): ModelClient {
  const ai = new GoogleGenAI({ apiKey });
  return {
    async generate({ system, turns, signal }) {
      const response = await ai.models.generateContent({
        model,
        contents: turns.map((t) => ({
          role: t.role === "user" ? "user" : "model",
          parts: [{ text: t.text }],
        })),
        config: {
          systemInstruction: system,
          temperature: TEMPERATURE,
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          responseMimeType: "application/json",
          responseJsonSchema: RESPONSE_SCHEMA,
          // Thinking tokens would count against the 700-token cap and cut the JSON short.
          thinkingConfig: { thinkingBudget: 0 },
          abortSignal: signal,
        },
      });
      return response.text ?? "";
    },
  };
}
