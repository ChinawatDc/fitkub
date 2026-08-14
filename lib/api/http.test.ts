import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { apiErrorResponse, zodErrorResponse } from "@/lib/api/http";
import { LineAuthError } from "@/lib/line/auth";

vi.mock("@/lib/sentry", () => ({
  captureException: vi.fn(async () => {}),
}));

describe("http helpers", () => {
  it("zodErrorResponse 400", async () => {
    const parsed = z.object({ n: z.number() }).safeParse({ n: "x" });
    if (parsed.success) throw new Error("expected fail");
    const res = zodErrorResponse(parsed.error);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("Invalid body");
  });

  it("LineAuthError does not call sentry", async () => {
    const { captureException } = await import("@/lib/sentry");
    const res = await apiErrorResponse(new LineAuthError("no", "UNAUTHORIZED"), "test");
    expect(res.status).toBe(401);
    expect(captureException).not.toHaveBeenCalled();
  });
});
