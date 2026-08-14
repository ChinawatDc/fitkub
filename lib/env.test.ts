import { afterEach, describe, expect, it, vi } from "vitest";
import { env } from "@/lib/env";

describe("env.assertProductionReady", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("no-op outside production", () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("VERCEL_ENV", "");
    expect(() => env.assertProductionReady()).not.toThrow();
  });

  it("throws when production missing AI", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect(() => env.assertProductionReady()).toThrow(/OPENAI_API_KEY or ANTHROPIC_API_KEY/);
  });

  it("throws when production missing LIFF", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("OPENAI_API_KEY", "sk-test");
    vi.stubEnv("LIFF_ID", "");
    vi.stubEnv("NEXT_PUBLIC_LIFF_ID", "");
    expect(() => env.assertProductionReady()).toThrow(/LIFF_ID/);
  });
});
