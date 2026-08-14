import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveLlmProvider } from "@/lib/ai/llm-client";

describe("resolveLlmProvider", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prefers OpenAI when both set", () => {
    vi.stubEnv("OPENAI_API_KEY", "sk-o");
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-a");
    expect(resolveLlmProvider()).toBe("openai");
  });
  it("falls back to anthropic", () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-a");
    expect(resolveLlmProvider()).toBe("anthropic");
  });
  it("null when none", () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect(resolveLlmProvider()).toBeNull();
  });
});
