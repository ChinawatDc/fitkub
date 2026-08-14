import { describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";

vi.mock("@/lib/stripe", () => ({
  getStripe: vi.fn(async () => null),
  stripeWebhookSecret: vi.fn(() => ""),
}));
vi.mock("@/lib/db/client", () => ({
  getDb: () => ({
    execute: vi.fn(async () => ({ rows: [{ "?column?": 1 }] })),
  }),
}));

describe("GET /api/health", () => {
  it("reports env checks without requiring production", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.checks.cronSecret).toBe(true);
    expect(body.checks.lineSecret).toBe(true);
    expect(body.checks.database).toBe(true);
  });
});
