import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/line/webhook-handlers", () => ({
  expireUnverifiedGroups: vi.fn(async () => ({ expired: 0, left: 0 })),
}));
vi.mock("@/lib/habits", () => ({
  sendHabitEveningPings: vi.fn(async () => ({ sent: 0 })),
}));
vi.mock("@/lib/nutrition/weekly", () => ({
  runWeeklySummaries: vi.fn(async () => ({ skipped: false, count: 0 })),
}));
vi.mock("@/lib/nutrition/plans", () => ({
  generateAndPushDailyPlanForUser: vi.fn(async () => ({ skipped: true })),
}));
vi.mock("@/lib/db/client", () => ({
  getDb: () => ({
    query: {
      userProfiles: { findMany: async () => [] },
    },
  }),
}));

import { GET as dailyGet } from "@/app/api/cron/daily-plan/route";
import { GET as habitGet } from "@/app/api/cron/habit-evening/route";
import { GET as weeklyGet } from "@/app/api/cron/weekly-summary/route";
import { GET as expireGet } from "@/app/api/cron/verify-expiry/route";

function cronReq(path: string, auth = true) {
  return new Request(`https://fitkub.test${path}`, {
    headers: auth ? { authorization: "Bearer test-cron-secret" } : {},
  });
}

describe("cron routes", () => {
  it("daily-plan 401 without secret", async () => {
    const res = await dailyGet(cronReq("/api/cron/daily-plan", false));
    expect(res.status).toBe(401);
  });
  it("daily-plan 200", async () => {
    const res = await dailyGet(cronReq("/api/cron/daily-plan"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
  });
  it("habit-evening 401 / 200", async () => {
    expect((await habitGet(cronReq("/api/cron/habit-evening", false))).status).toBe(401);
    expect((await habitGet(cronReq("/api/cron/habit-evening"))).status).toBe(200);
  });
  it("weekly-summary 200", async () => {
    expect((await weeklyGet(cronReq("/api/cron/weekly-summary"))).status).toBe(200);
  });
  it("verify-expiry 200", async () => {
    expect((await expireGet(cronReq("/api/cron/verify-expiry"))).status).toBe(200);
  });
});
