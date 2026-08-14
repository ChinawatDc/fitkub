import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyLineSignature } from "@/lib/line/client";

describe("verifyLineSignature", () => {
  const body = '{"events":[]}';
  const valid = createHmac("sha256", "test-line-secret").update(body).digest("base64");

  it("true for matching hmac", () => {
    expect(verifyLineSignature(body, valid)).toBe(true);
  });
  it("false without signature", () => {
    expect(verifyLineSignature(body, null)).toBe(false);
  });
  it("false for wrong", () => {
    expect(verifyLineSignature(body, "AAAA")).toBe(false);
  });
});
