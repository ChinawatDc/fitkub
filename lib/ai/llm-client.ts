import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { env } from "@/lib/env";

let openaiClient: OpenAI | null = null;
let anthropicClient: Anthropic | null = null;

export function getOpenAIClient(): OpenAI | null {
  if (!env.openaiApiKey) return null;
  if (!openaiClient) {
    openaiClient = new OpenAI({ apiKey: env.openaiApiKey });
  }
  return openaiClient;
}

export function getAnthropicClient(): Anthropic | null {
  if (!env.anthropicApiKey) return null;
  if (!anthropicClient) {
    anthropicClient = new Anthropic({ apiKey: env.anthropicApiKey });
  }
  return anthropicClient;
}

export type LlmProvider = "openai" | "anthropic";

/** Prefer OpenAI when both keys exist (same policy as vision/menu modules). */
export function resolveLlmProvider(): LlmProvider | null {
  if (env.openaiApiKey) return "openai";
  if (env.anthropicApiKey) return "anthropic";
  return null;
}
