import type { z } from "zod";
import { getAnthropicClient, getOpenAIClient, resolveLlmProvider } from "@/lib/ai/llm-client";
import type { VisionMediaType } from "@/lib/image/prepare-for-vision";

export type { VisionMediaType };

export function parseVisionText<S extends z.ZodType>(
  text: string,
  schema: S,
  noJsonError: string,
): { parsed: z.output<S>; raw: unknown } {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error(noJsonError);
  }
  const raw = JSON.parse(jsonMatch[0]) as unknown;
  return { parsed: schema.parse(raw), raw };
}

async function analyzeWithOpenAI<S extends z.ZodType>(input: {
  system: string;
  userPrompt: string;
  schema: S;
  imageBytes: Buffer;
  mediaType: VisionMediaType;
  noJsonError: string;
}) {
  const client = getOpenAIClient();
  if (!client) throw new Error("OPENAI_API_KEY not set");
  const dataUrl = `data:${input.mediaType};base64,${input.imageBytes.toString("base64")}`;
  const response = await client.chat.completions.create({
    model: "gpt-4o",
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: input.system },
      {
        role: "user",
        content: [
          { type: "text", text: input.userPrompt },
          { type: "image_url", image_url: { url: dataUrl } },
        ],
      },
    ],
    max_tokens: 1024,
  });
  const text = response.choices[0]?.message?.content || "";
  return parseVisionText(text, input.schema, input.noJsonError);
}

async function analyzeWithAnthropic<S extends z.ZodType>(input: {
  system: string;
  userPrompt: string;
  schema: S;
  imageBytes: Buffer;
  mediaType: VisionMediaType;
  noJsonError: string;
}) {
  const client = getAnthropicClient();
  if (!client) throw new Error("ANTHROPIC_API_KEY not set");
  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    system: input.system,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: input.mediaType,
              data: input.imageBytes.toString("base64"),
            },
          },
          { type: "text", text: input.userPrompt },
        ],
      },
    ],
  });
  const textBlock = response.content.find((c) => c.type === "text");
  const text = textBlock && textBlock.type === "text" ? textBlock.text : "";
  return parseVisionText(text, input.schema, input.noJsonError);
}

export async function analyzeImageToJson<S extends z.ZodType>(input: {
  system: string;
  userPrompt: string;
  schema: S;
  imageBytes: Buffer;
  mediaType?: VisionMediaType;
  noJsonError: string;
}): Promise<{ parsed: z.output<S>; raw: unknown }> {
  const mediaType = input.mediaType ?? "image/jpeg";
  const provider = resolveLlmProvider();
  const payload = { ...input, mediaType };
  if (provider === "openai") return analyzeWithOpenAI(payload);
  if (provider === "anthropic") return analyzeWithAnthropic(payload);
  throw new Error("Set OPENAI_API_KEY or ANTHROPIC_API_KEY for vision");
}
