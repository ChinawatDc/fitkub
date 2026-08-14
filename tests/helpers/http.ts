import { LineAuthError } from "@/lib/line/auth";

export const TEST_USER = {
  id: "11111111-1111-4111-8111-111111111111",
  lineUserId: "Utest",
  displayName: "Tester",
  isAdmin: false,
};

export function jsonReq(
  url: string,
  init?: {
    method?: string;
    body?: unknown;
    headers?: Record<string, string>;
    bearer?: boolean;
  },
) {
  const headers = new Headers(init?.headers);
  if (init?.bearer !== false) {
    headers.set("authorization", "Bearer test-id-token");
  }
  if (init?.body !== undefined && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  return new Request(url, {
    method: init?.method ?? "GET",
    headers,
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
}

export async function readJson(res: Response) {
  return { status: res.status, body: await res.json() };
}

export function mockRequireLineUser() {
  return async (req: Request) => {
    const h = req.headers.get("authorization");
    if (!h?.startsWith("Bearer ")) {
      throw new LineAuthError("Unauthorized", "UNAUTHORIZED");
    }
    return {
      id: { sub: TEST_USER.lineUserId, exp: 9999999999, iss: "https://access.line.me", aud: "x" },
      user: TEST_USER,
    };
  };
}

export function mockAssertAdmin(req: Request) {
  const h = req.headers.get("authorization");
  if (!h?.startsWith("Bearer ")) {
    throw new Response(JSON.stringify({ error: "Unauthorized", code: "UNAUTHORIZED" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  return { line: { sub: "Uadmin" }, user: { ...TEST_USER, isAdmin: true } };
}
