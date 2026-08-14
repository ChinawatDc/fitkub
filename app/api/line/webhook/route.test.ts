import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const handleLineEvents = vi.fn(async () => {});
vi.mock("@/lib/line/webhook-handlers", () => ({
  handleLineEvents: (...args: unknown[]) => handleLineEvents(...args),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: vi.fn(() => true),
}));

import { rateLimit } from "@/lib/rate-limit";
import { POST } from "@/app/api/line/webhook/route";

function signedRequest(body: string, signature?: string | null) {
  const headers: Record<string, string> = { "x-forwarded-for": "1.1.1.1" };
  if (signature !== null) {
    headers["x-line-signature"] =
      signature ?? createHmac("sha256", "test-line-secret").update(body).digest("base64");
  }
  return new Request("https://fitkub.test/api/line/webhook", {
    method: "POST",
    headers,
    body,
  });
}

describe("POST /api/line/webhook", () => {
  beforeEach(() => {
    handleLineEvents.mockClear();
    vi.mocked(rateLimit).mockReturnValue(true);
  });

  it("401 without signature", async () => {
    const res = await POST(signedRequest("{}", null));
    expect(res.status).toBe(401);
    expect(handleLineEvents).not.toHaveBeenCalled();
  });

  it("401 invalid signature", async () => {
    const res = await POST(signedRequest("{}", "nope"));
    expect(res.status).toBe(401);
  });

  it("200 valid signature", async () => {
    const res = await POST(signedRequest('{"events":[]}'));
    expect(res.status).toBe(200);
    expect(handleLineEvents).toHaveBeenCalledWith([]);
  });

  it("429 when rate limited", async () => {
    vi.mocked(rateLimit).mockReturnValue(false);
    const res = await POST(signedRequest('{"events":[]}'));
    expect(res.status).toBe(429);
  });
});
