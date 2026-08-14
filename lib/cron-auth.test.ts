import { describe, expect, it } from "vitest";
import { assertCronAuthorized } from "@/lib/cron-auth";

function req(headers: Record<string, string>) {
  return new Request("https://fitkub.test/api/cron/x", { headers });
}

describe("assertCronAuthorized", () => {
  it("accepts Bearer", () => {
    expect(() =>
      assertCronAuthorized(req({ authorization: "Bearer test-cron-secret" })),
    ).not.toThrow();
  });
  it("accepts x-cron-secret", () => {
    expect(() => assertCronAuthorized(req({ "x-cron-secret": "test-cron-secret" }))).not.toThrow();
  });
  it("rejects missing", () => {
    try {
      assertCronAuthorized(req({}));
      throw new Error("expected throw");
    } catch (e) {
      expect(e).toBeInstanceOf(Response);
      expect((e as Response).status).toBe(401);
    }
  });
  it("rejects wrong", () => {
    try {
      assertCronAuthorized(req({ authorization: "Bearer nope" }));
      throw new Error("expected throw");
    } catch (e) {
      expect((e as Response).status).toBe(401);
    }
  });
});
