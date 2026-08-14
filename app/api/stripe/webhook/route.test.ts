import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/stripe", () => ({
  getStripe: vi.fn(async () => null),
  stripeWebhookSecret: vi.fn(() => ""),
}));

import { POST } from "@/app/api/stripe/webhook/route";
import { getStripe, stripeWebhookSecret } from "@/lib/stripe";

describe("POST /api/stripe/webhook", () => {
  it("503 when not configured", async () => {
    const res = await POST(new Request("https://fitkub.test/api/stripe/webhook", { method: "POST" }));
    expect(res.status).toBe(503);
  });

  it("400 missing signature", async () => {
    vi.mocked(getStripe).mockResolvedValue({ webhooks: { constructEvent: vi.fn() } } as never);
    vi.mocked(stripeWebhookSecret).mockReturnValue("whsec");
    const res = await POST(
      new Request("https://fitkub.test/api/stripe/webhook", { method: "POST", body: "{}" }),
    );
    expect(res.status).toBe(400);
  });

  it("400 invalid signature", async () => {
    vi.mocked(getStripe).mockResolvedValue({
      webhooks: {
        constructEvent: vi.fn(() => {
          throw new Error("bad sig");
        }),
      },
    } as never);
    vi.mocked(stripeWebhookSecret).mockReturnValue("whsec");
    const res = await POST(
      new Request("https://fitkub.test/api/stripe/webhook", {
        method: "POST",
        headers: { "stripe-signature": "sig" },
        body: "{}",
      }),
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("invalid signature");
  });
});
