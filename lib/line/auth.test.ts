import { afterEach, describe, expect, it, vi } from "vitest";
import {
  LineAuthError,
  getBearerToken,
  isTokenExpiredMessage,
  lineAuthErrorResponse,
  verifyLineIdToken,
} from "@/lib/line/auth";

describe("getBearerToken", () => {
  it("parses", () => {
    const req = new Request("https://x", { headers: { authorization: "Bearer abc" } });
    expect(getBearerToken(req)).toBe("abc");
  });
  it("null when missing", () => {
    expect(getBearerToken(new Request("https://x"))).toBeNull();
  });
});

describe("isTokenExpiredMessage", () => {
  it("detects", () => {
    expect(isTokenExpiredMessage("IdToken expired")).toBe(true);
    expect(isTokenExpiredMessage("ok")).toBe(false);
  });
});

describe("lineAuthErrorResponse", () => {
  it("uses LineAuthError code", async () => {
    const res = lineAuthErrorResponse(new LineAuthError("nope", "UNAUTHORIZED"));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.code).toBe("UNAUTHORIZED");
  });
  it("expired from Error message", async () => {
    const res = lineAuthErrorResponse(new Error("id token expired"));
    const body = await res.json();
    expect(body.code).toBe("LINE_ID_TOKEN_EXPIRED");
  });
});

describe("verifyLineIdToken", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns payload", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ sub: "U1", exp: 1, iss: "i", aud: "a" }),
      })),
    );
    const id = await verifyLineIdToken("tok");
    expect(id.sub).toBe("U1");
  });

  it("expired", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: false,
        status: 400,
        text: async () => "idtoken expired",
      })),
    );
    await expect(verifyLineIdToken("tok")).rejects.toMatchObject({ code: "LINE_ID_TOKEN_EXPIRED" });
  });

  it("missing sub", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ exp: 1, iss: "i", aud: "a" }),
      })),
    );
    await expect(verifyLineIdToken("tok")).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
