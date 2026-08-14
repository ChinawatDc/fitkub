import { beforeEach, describe, expect, it, vi } from "vitest";
import { LineAuthError } from "@/lib/line/auth";
import { createChain } from "@/tests/mocks/db";
import { TEST_USER, jsonReq, mockRequireLineUser, readJson } from "@/tests/helpers/http";

const { db } = vi.hoisted(() => {
  const emptyQuery = () => ({
    findFirst: vi.fn(async () => null),
    findMany: vi.fn(async () => []),
  });
  return {
    db: {
      query: {
        userProfiles: emptyQuery(),
        users: emptyQuery(),
        lineGroups: emptyQuery(),
        groupMembers: emptyQuery(),
        foodLogs: emptyQuery(),
        exerciseLogs: emptyQuery(),
        weightLogs: emptyQuery(),
        dailyPlans: emptyQuery(),
        notificationPreferences: emptyQuery(),
        paymentSlips: emptyQuery(),
      },
      select: vi.fn(),
      insert: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
});

vi.mock("@/lib/db/client", () => ({ getDb: () => db }));
vi.mock("@/lib/line/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/line/auth")>();
  const { mockRequireLineUser } = await import("@/tests/helpers/http");
  return { ...actual, requireLineUser: vi.fn(mockRequireLineUser()) };
});
vi.mock("@/lib/r2/client", () => ({
  getPresignedGetUrl: vi.fn(async () => "https://img.test/x"),
  uploadPrivateObject: vi.fn(async () => {}),
  paymentSlipKey: vi.fn(() => "slips/x.jpg"),
}));
vi.mock("@/lib/sentry", () => ({ captureException: vi.fn(async () => {}) }));
vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn(async () => {}) }));
vi.mock("@/lib/nutrition/plans", () => ({
  upsertWeight: vi.fn(async () => {}),
  getDayCalorieSummary: vi.fn(async () => ({
    eaten: 100,
    burned: 20,
    net: 80,
    remaining: 1700,
    budget: 1800,
    plan: null,
  })),
  generateDailyPlanAfterOnboarding: vi.fn(async () => {}),
  generateDailyPlanForUser: vi.fn(async () => {}),
}));
vi.mock("@/lib/habits", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/habits")>();
  return { ...actual, upsertHabitLog: vi.fn(async () => ({ loggedAt: "2026-08-14" })) };
});
vi.mock("@/lib/food/delete-log", () => ({
  deleteFoodLog: vi.fn(async () => true),
}));
vi.mock("@/lib/exercise/delete-log", () => ({
  deleteExerciseLog: vi.fn(async () => true),
}));
vi.mock("@/lib/exercise/process-image", () => ({
  processExerciseImageJob: vi.fn(async () => {}),
}));
vi.mock("@/lib/notifications/prefs", () => ({
  getNotificationPrefs: vi.fn(async () => ({
    dailyPlanEnabled: true,
    habitPingEnabled: true,
    weeklySummaryEnabled: true,
    channel: "line_1to1",
    timezone: "Asia/Bangkok",
  })),
  upsertNotificationPrefs: vi.fn(async (_id: string, patch: object) => ({
    dailyPlanEnabled: true,
    habitPingEnabled: true,
    weeklySummaryEnabled: true,
    channel: "line_1to1",
    timezone: "Asia/Bangkok",
    ...patch,
  })),
  setHabitPingEnabled: vi.fn(async () => true),
}));
vi.mock("@/lib/tenant", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/tenant")>();
  return {
    ...actual,
    primaryActiveGroupForUser: vi.fn(async () => null),
    listActiveGroupsForUser: vi.fn(async () => []),
    entitlementBlockReason: vi.fn(async () => null),
    exerciseUploadBlockReason: vi.fn(() => null),
    pdfBlockReason: vi.fn(() => "แผน Free ยังไม่มีรายงาน PDF"),
    assertCanAddMember: vi.fn(async () => {}),
    syncLineGroupMembers: vi.fn(async () => {}),
  };
});
vi.mock("@/lib/line/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/line/client")>();
  return { ...actual, pushMessage: vi.fn(async () => null) };
});
vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return { ...actual, after: (fn: () => unknown) => void Promise.resolve().then(() => fn()) };
});

import { GET as profileGet, PUT as profilePut } from "@/app/api/profile/route";
import { GET as foodList } from "@/app/api/food-logs/route";
import { GET as foodGet, PATCH as foodPatch, DELETE as foodDelete } from "@/app/api/food-logs/[id]/route";
import { GET as weightGet, POST as weightPost } from "@/app/api/weight-logs/route";
import { GET as habitGet, POST as habitPost } from "@/app/api/habit-logs/route";
import { GET as exList } from "@/app/api/exercise-logs/route";
import { GET as exGet, PATCH as exPatch, DELETE as exDelete } from "@/app/api/exercise-logs/[id]/route";
import { POST as exUpload } from "@/app/api/exercise-logs/upload/route";
import { GET as plansGet } from "@/app/api/plans/route";
import { GET as planDateGet } from "@/app/api/plans/[date]/route";
import { GET as dashGet } from "@/app/api/dashboard/summary/route";
import { GET as dashHomeGet } from "@/app/api/dashboard/home/route";
import { GET as prefsGet, PUT as prefsPut } from "@/app/api/notification-prefs/route";
import { POST as verifyPost } from "@/app/api/groups/verify/route";
import { POST as exportPost } from "@/app/api/export/monthly/route";
import { GET as billingPlanGet } from "@/app/api/billing/plan/route";
import { POST as checkoutPost } from "@/app/api/billing/checkout/route";
import { POST as portalPost } from "@/app/api/billing/portal/route";
import { GET as slipsGet } from "@/app/api/billing/slips/route";
import { requireLineUser } from "@/lib/line/auth";
import { pdfBlockReason, primaryActiveGroupForUser } from "@/lib/tenant";

const params = { params: Promise.resolve({ id: "log-1" }) };
const dateParams = { params: Promise.resolve({ date: "2026-08-14" }) };

describe("LINE-auth API routes", () => {
  beforeEach(() => {
    vi.mocked(requireLineUser).mockImplementation(mockRequireLineUser());
    db.query.userProfiles.findFirst.mockResolvedValue(null);
    db.query.foodLogs.findFirst.mockResolvedValue(null);
    db.query.exerciseLogs.findFirst.mockResolvedValue(null);
    db.query.dailyPlans.findFirst.mockResolvedValue(null);
    db.query.lineGroups.findFirst.mockResolvedValue(null);
    db.query.groupMembers.findFirst.mockResolvedValue(null);
    db.query.weightLogs.findMany.mockResolvedValue([]);
    db.query.exerciseLogs.findMany.mockResolvedValue([]);
    db.query.dailyPlans.findMany.mockResolvedValue([]);
    db.select.mockImplementation(() => createChain([]));
  });

  it("401 without bearer on profile GET", async () => {
    const res = await profileGet(jsonReq("https://fitkub.test/api/profile", { bearer: false }));
    expect(res.status).toBe(401);
  });

  it("profile GET 200", async () => {
    const res = await profileGet(jsonReq("https://fitkub.test/api/profile"));
    const { status, body } = await readJson(res);
    expect(status).toBe(200);
    expect(body.user.id).toBe(TEST_USER.id);
  });

  it("profile PUT invalid body 400", async () => {
    const res = await profilePut(
      jsonReq("https://fitkub.test/api/profile", { method: "PUT", body: { heightCm: 10 } }),
    );
    expect(res.status).toBe(400);
  });

  it("food list 200", async () => {
    const res = await foodList(jsonReq("https://fitkub.test/api/food-logs"));
    expect(res.status).toBe(200);
  });

  it("food GET 404", async () => {
    const res = await foodGet(jsonReq("https://fitkub.test/api/food-logs/log-1"), params);
    expect(res.status).toBe(404);
  });

  it("food PATCH 400", async () => {
    const res = await foodPatch(
      jsonReq("https://fitkub.test/api/food-logs/log-1", { method: "PATCH", body: { calories: -1 } }),
      params,
    );
    expect(res.status).toBe(400);
  });

  it("food PATCH 200 when found", async () => {
    db.query.foodLogs.findFirst.mockResolvedValue({
      id: "log-1",
      userId: TEST_USER.id,
      foodName: "a",
      mealType: "lunch",
      calories: "100",
      proteinG: "1",
      carbsG: "1",
      fatG: "1",
    });
    db.update.mockReturnValue({
      set: () => ({
        where: () => ({
          returning: async () => [{ id: "log-1", foodName: "b", isConfirmed: true }],
        }),
      }),
    } as never);
    const res = await foodPatch(
      jsonReq("https://fitkub.test/api/food-logs/log-1", { method: "PATCH", body: { foodName: "b" } }),
      params,
    );
    expect(res.status).toBe(200);
  });

  it("food DELETE 200", async () => {
    const res = await foodDelete(jsonReq("https://fitkub.test/api/food-logs/log-1", { method: "DELETE" }), params);
    expect(res.status).toBe(200);
  });

  it("weight POST 400 / 200", async () => {
    expect(
      (await weightPost(jsonReq("https://fitkub.test/api/weight-logs", { method: "POST", body: { weightKg: 1 } })))
        .status,
    ).toBe(400);
    expect(
      (await weightPost(jsonReq("https://fitkub.test/api/weight-logs", { method: "POST", body: { weightKg: 65.5 } })))
        .status,
    ).toBe(200);
  });

  it("weight GET 200", async () => {
    expect((await weightGet(jsonReq("https://fitkub.test/api/weight-logs"))).status).toBe(200);
  });

  it("habit POST 400 / 200", async () => {
    expect(
      (await habitPost(jsonReq("https://fitkub.test/api/habit-logs", { method: "POST", body: { habitType: "x" } })))
        .status,
    ).toBe(400);
    expect(
      (
        await habitPost(
          jsonReq("https://fitkub.test/api/habit-logs", {
            method: "POST",
            body: { habitType: "water", value: 8 },
          }),
        )
      ).status,
    ).toBe(200);
  });

  it("habit GET 200", async () => {
    expect((await habitGet(jsonReq("https://fitkub.test/api/habit-logs"))).status).toBe(200);
  });

  it("exercise list/get/patch/delete", async () => {
    expect((await exList(jsonReq("https://fitkub.test/api/exercise-logs"))).status).toBe(200);
    expect((await exGet(jsonReq("https://fitkub.test/api/exercise-logs/log-1"), params)).status).toBe(404);
    expect(
      (
        await exPatch(
          jsonReq("https://fitkub.test/api/exercise-logs/log-1", { method: "PATCH", body: { durationMin: -2 } }),
          params,
        )
      ).status,
    ).toBe(400);
    db.query.exerciseLogs.findFirst.mockResolvedValue({
      id: "log-1",
      userId: TEST_USER.id,
      activityName: "run",
      activityType: "run",
      durationMin: "10",
      distanceKm: "1",
      caloriesBurned: "100",
    });
    db.update.mockReturnValue({
      set: () => ({
        where: () => ({ returning: async () => [{ id: "log-1", isConfirmed: true }] }),
      }),
    } as never);
    expect(
      (
        await exPatch(
          jsonReq("https://fitkub.test/api/exercise-logs/log-1", { method: "PATCH", body: { activityName: "วิ่ง" } }),
          params,
        )
      ).status,
    ).toBe(200);
    expect(
      (await exDelete(jsonReq("https://fitkub.test/api/exercise-logs/log-1", { method: "DELETE" }), params)).status,
    ).toBe(200);
  });

  it("exercise upload 400 without file", async () => {
    const req = new Request("https://fitkub.test/api/exercise-logs/upload", {
      method: "POST",
      headers: { authorization: "Bearer t" },
      body: new FormData(),
    });
    expect((await exUpload(req)).status).toBe(400);
  });

  it("plans list 200 and invalid date 400", async () => {
    db.select.mockImplementation(() => {
      const chain = {
        from: () => ({
          where: () => Promise.resolve([{ n: 0 }]),
        }),
      };
      return chain as never;
    });
    expect((await plansGet(jsonReq("https://fitkub.test/api/plans"))).status).toBe(200);
    expect(
      (await planDateGet(jsonReq("https://fitkub.test/api/plans/nope"), { params: Promise.resolve({ date: "nope" }) }))
        .status,
    ).toBe(400);
    expect((await planDateGet(jsonReq("https://fitkub.test/api/plans/2026-08-14"), dateParams)).status).toBe(404);
  });

  it("dashboard 200", async () => {
    db.select.mockImplementation(() => {
      const chain = {
        from: () => ({
          where: () => Promise.resolve([{ n: 0 }]),
        }),
      };
      return chain as never;
    });
    expect((await dashGet(jsonReq("https://fitkub.test/api/dashboard/summary"))).status).toBe(200);
    expect((await dashHomeGet(jsonReq("https://fitkub.test/api/dashboard/home"))).status).toBe(200);
  });

  it("notification prefs 400 / 200", async () => {
    expect((await prefsGet(jsonReq("https://fitkub.test/api/notification-prefs"))).status).toBe(200);
    expect(
      (
        await prefsPut(
          jsonReq("https://fitkub.test/api/notification-prefs", { method: "PUT", body: { dailyPlanEnabled: "x" } }),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await prefsPut(
          jsonReq("https://fitkub.test/api/notification-prefs", { method: "PUT", body: { dailyPlanEnabled: false } }),
        )
      ).status,
    ).toBe(200);
  });

  it("verify groupId required", async () => {
    const res = await verifyPost(jsonReq("https://fitkub.test/api/groups/verify", { method: "POST", body: {} }));
    expect(res.status).toBe(400);
  });

  it("export monthly blocked without group / pdf", async () => {
    vi.mocked(primaryActiveGroupForUser).mockResolvedValue(null);
    expect(
      (await exportPost(jsonReq("https://fitkub.test/api/export/monthly", { method: "POST", body: {} }))).status,
    ).toBe(400);
    vi.mocked(primaryActiveGroupForUser).mockResolvedValue({
      groupId: "g1",
      plan: "free",
      verifiedAt: new Date("2020-01-01"),
      createdAt: new Date("2020-01-01"),
    } as never);
    vi.mocked(pdfBlockReason).mockReturnValue("blocked");
    expect(
      (await exportPost(jsonReq("https://fitkub.test/api/export/monthly", { method: "POST", body: {} }))).status,
    ).toBe(403);
  });

  it("billing plan 200 without group", async () => {
    vi.mocked(primaryActiveGroupForUser).mockResolvedValue(null);
    const res = await billingPlanGet(jsonReq("https://fitkub.test/api/billing/plan"));
    const { status, body } = await readJson(res);
    expect(status).toBe(200);
    expect(body.plan).toBe("free");
  });

  it("checkout 503 without stripe price", async () => {
    const res = await checkoutPost(jsonReq("https://fitkub.test/api/billing/checkout", { method: "POST", body: {} }));
    expect(res.status).toBe(503);
  });

  it("portal 503 without stripe", async () => {
    const res = await portalPost(jsonReq("https://fitkub.test/api/billing/portal", { method: "POST", body: {} }));
    expect(res.status).toBe(503);
  });

  it("slips GET empty", async () => {
    vi.mocked(primaryActiveGroupForUser).mockResolvedValue(null);
    const res = await slipsGet(jsonReq("https://fitkub.test/api/billing/slips"));
    const { status, body } = await readJson(res);
    expect(status).toBe(200);
    expect(body.items).toEqual([]);
  });

  it("requireLineUser LineAuthError path", async () => {
    vi.mocked(requireLineUser).mockRejectedValue(new LineAuthError("Unauthorized", "UNAUTHORIZED"));
    const res = await profileGet(jsonReq("https://fitkub.test/api/profile"));
    expect(res.status).toBe(401);
  });
});
