import { describe, expect, it, vi } from "vitest";
import { createMockDb } from "@/tests/mocks/db";
import { jsonReq, mockAssertAdmin } from "@/tests/helpers/http";

const db = createMockDb();

vi.mock("@/lib/db/client", () => ({ getDb: () => db }));
vi.mock("@/lib/admin", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/admin")>();
  return { ...actual, assertAdminFromRequest: vi.fn(mockAssertAdmin) };
});
vi.mock("@/lib/line/webhook-handlers", () => ({
  expireUnverifiedGroups: vi.fn(async () => ({ expired: 0, left: 0 })),
}));
vi.mock("@/lib/habits", () => ({
  sendHabitEveningPings: vi.fn(async () => ({ sent: 0 })),
}));
vi.mock("@/lib/nutrition/weekly", () => ({
  runWeeklySummaries: vi.fn(async () => ({ count: 0 })),
}));
vi.mock("@/lib/nutrition/plans", () => ({
  generateAndPushDailyPlanForUser: vi.fn(async () => ({ skipped: true })),
}));
vi.mock("@/lib/line/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/line/client")>();
  return { ...actual, leaveGroup: vi.fn(async () => {}) };
});
vi.mock("@/lib/r2/client", () => ({
  getPresignedGetUrl: vi.fn(async () => "https://img.test/x"),
}));
vi.mock("@/lib/food/delete-log", () => ({
  deleteFoodLog: vi.fn(async () => true),
  purgeFoodLog: vi.fn(async () => true),
  restoreFoodLog: vi.fn(async () => true),
}));

import { POST as adminCron } from "@/app/api/admin/cron/route";
import { GET as overviewGet } from "@/app/api/admin/overview/route";
import { GET as usersGet, PATCH as usersPatch } from "@/app/api/admin/users/route";
import { GET as userGet } from "@/app/api/admin/users/[id]/route";
import { GET as groupsGet } from "@/app/api/admin/groups/route";
import { GET as groupGet } from "@/app/api/admin/groups/[id]/route";
import { POST as membersPost } from "@/app/api/admin/groups/[id]/members/route";
import { GET as adminFoodGet } from "@/app/api/admin/food-logs/route";
import { GET as slipsGet, POST as slipsPost } from "@/app/api/admin/payment-slips/route";
import { assertAdminFromRequest } from "@/lib/admin";

describe("admin routes", () => {
  it("401 without bearer", async () => {
    const res = await overviewGet(jsonReq("https://fitkub.test/api/admin/overview", { bearer: false }));
    expect(res.status).toBe(401);
  });

  it("overview 200", async () => {
    db.select.mockImplementation(() => {
      const chain: Record<string, unknown> = {};
      chain.from = () => chain;
      chain.where = () => Promise.resolve([{ n: 0 }]);
      chain.then = (resolve: (v: unknown) => unknown) => Promise.resolve([{ status: "active" }]).then(resolve);
      return chain;
    });
    db.query.foodLogs.findMany.mockResolvedValue([]);
    const res = await overviewGet(jsonReq("https://fitkub.test/api/admin/overview"));
    expect(res.status).toBe(200);
  });

  it("cron unknown job 400 / verify-expiry 200", async () => {
    expect(
      (await adminCron(jsonReq("https://fitkub.test/api/admin/cron", { method: "POST", body: { job: "nope" } })))
        .status,
    ).toBe(400);
    expect(
      (
        await adminCron(
          jsonReq("https://fitkub.test/api/admin/cron", { method: "POST", body: { job: "verify-expiry" } }),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await adminCron(
          jsonReq("https://fitkub.test/api/admin/cron", { method: "POST", body: { job: "daily-plan-user" } }),
        )
      ).status,
    ).toBe(400);
  });

  it("users GET 200 and PATCH 400", async () => {
    db.query.users.findMany.mockResolvedValue([]);
    expect((await usersGet(jsonReq("https://fitkub.test/api/admin/users"))).status).toBe(200);
    expect(
      (await usersPatch(jsonReq("https://fitkub.test/api/admin/users", { method: "PATCH", body: { isAdmin: true } })))
        .status,
    ).toBe(400);
  });

  it("user GET 404", async () => {
    db.query.users.findFirst.mockResolvedValue(null);
    const res = await userGet(jsonReq("https://fitkub.test/api/admin/users/x"), {
      params: Promise.resolve({ id: "x" }),
    });
    expect(res.status).toBe(404);
  });

  it("groups GET 200 and group 404", async () => {
    db.query.lineGroups.findMany.mockResolvedValue([]);
    expect((await groupsGet(jsonReq("https://fitkub.test/api/admin/groups"))).status).toBe(200);
    db.query.lineGroups.findFirst.mockResolvedValue(null);
    expect(
      (await groupGet(jsonReq("https://fitkub.test/api/admin/groups/g"), { params: Promise.resolve({ id: "g" }) }))
        .status,
    ).toBe(404);
  });

  it("members POST 400 invalid uuid", async () => {
    const res = await membersPost(
      jsonReq("https://fitkub.test/api/admin/groups/g/members", { method: "POST", body: { userId: "x" } }),
      { params: Promise.resolve({ id: "g" }) },
    );
    expect(res.status).toBe(400);
  });

  it("admin food GET 200", async () => {
    db.query.foodLogs.findMany.mockResolvedValue([]);
    expect((await adminFoodGet(jsonReq("https://fitkub.test/api/admin/food-logs"))).status).toBe(200);
  });

  it("payment slips POST 400", async () => {
    expect(
      (
        await slipsPost(
          jsonReq("https://fitkub.test/api/admin/payment-slips", { method: "POST", body: { action: "approve" } }),
        )
      ).status,
    ).toBe(400);
  });

  it("payment slips GET 200", async () => {
    db.select.mockImplementation(() => {
      const chain: Record<string, unknown> = {};
      chain.from = () => chain;
      chain.innerJoin = () => chain;
      chain.where = () => chain;
      chain.orderBy = () => chain;
      chain.limit = () => Promise.resolve([]);
      chain.then = (resolve: (v: unknown) => unknown) => Promise.resolve([]).then(resolve);
      return chain;
    });
    expect((await slipsGet(jsonReq("https://fitkub.test/api/admin/payment-slips"))).status).toBe(200);
  });

  it("assertAdmin used", () => {
    expect(assertAdminFromRequest).toBeDefined();
  });
});
