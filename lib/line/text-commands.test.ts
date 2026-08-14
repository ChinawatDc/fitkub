import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  replyMessage,
  pushMessage,
  upsertUserByLineId,
  isAdminUserId,
  getTodayPlanForUser,
  getDayCalorieSummary,
  upsertWeight,
  upsertHabitLog,
  findFirst,
  TEST_USER,
} = vi.hoisted(() => {
  const TEST_USER = {
    id: "11111111-1111-4111-8111-111111111111",
    lineUserId: "Utest",
    displayName: "Tester",
    isAdmin: false,
  };
  return {
    TEST_USER,
    replyMessage: vi.fn(async () => null),
    pushMessage: vi.fn(async () => null),
    upsertUserByLineId: vi.fn(async () => TEST_USER),
    isAdminUserId: vi.fn(async () => false),
    getTodayPlanForUser: vi.fn(async () => null),
    getDayCalorieSummary: vi.fn(async () => ({
      eaten: 10,
      burned: 0,
      net: 10,
      remaining: null,
      budget: null,
    })),
    upsertWeight: vi.fn(async () => {}),
    upsertHabitLog: vi.fn(async () => ({ loggedAt: "2026-08-14" })),
    findFirst: vi.fn(async () => ({ onboardingCompleted: true })),
  };
});

vi.mock("@/lib/line/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/line/client")>();
  return { ...actual, replyMessage, pushMessage };
});
vi.mock("@/lib/users", () => ({ upsertUserByLineId: (...a: unknown[]) => upsertUserByLineId(...a) }));
vi.mock("@/lib/admin", () => ({ isAdminUserId: (...a: unknown[]) => isAdminUserId(...a) }));
vi.mock("@/lib/nutrition/plans", () => ({
  getTodayPlanForUser: (...a: unknown[]) => getTodayPlanForUser(...a),
  getOrCreateTodayPlanForUser: vi.fn(),
  toDailyPlanFlex: vi.fn(() => ({ type: "flex", altText: "plan", contents: { type: "bubble" } })),
  getDayCalorieSummary: (...a: unknown[]) => getDayCalorieSummary(...a),
  upsertWeight: (...a: unknown[]) => upsertWeight(...a),
}));
vi.mock("@/lib/habits", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/habits")>();
  return { ...actual, upsertHabitLog: (...a: unknown[]) => upsertHabitLog(...a) };
});
vi.mock("@/lib/db/client", () => ({
  getDb: () => ({ query: { userProfiles: { findFirst } } }),
}));
vi.mock("@/lib/tenant", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/tenant")>();
  return { ...actual, listActiveGroupsForUser: vi.fn(async () => []) };
});
vi.mock("@/lib/line/image-intent", () => ({ setImageIntent: vi.fn(async () => {}) }));
vi.mock("@/lib/line/after-log", () => ({ runAfterJob: vi.fn(async () => {}) }));
vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return { ...actual, after: (fn: () => unknown) => void Promise.resolve().then(() => fn()) };
});

import { handleTextCommand } from "@/lib/line/text-commands";

function event(text: string, extra?: { groupId?: string; userId?: string; replyToken?: string }) {
  return {
    type: "message",
    replyToken: extra?.replyToken ?? "r1",
    source: { userId: extra?.userId ?? "Utest", groupId: extra?.groupId },
    message: { type: "text", text },
  };
}

describe("handleTextCommand", () => {
  beforeEach(() => {
    replyMessage.mockClear();
    upsertWeight.mockClear();
    getTodayPlanForUser.mockClear();
  });

  it("group slash points to DM", async () => {
    await handleTextCommand(event("/แผน", { groupId: "Cgroup" }));
    expect(replyMessage).toHaveBeenCalled();
    const msgs = replyMessage.mock.calls[0][1] as Array<{ text?: string }>;
    expect(msgs[0].text).toContain("แชทส่วนตัว");
    expect(getTodayPlanForUser).not.toHaveBeenCalled();
  });

  it("DM /เมนู", async () => {
    await handleTextCommand(event("/เมนู"));
    expect(replyMessage).toHaveBeenCalled();
    const msgs = replyMessage.mock.calls[0][1] as Array<{ quickReply?: unknown }>;
    expect(msgs[0].quickReply).toBeTruthy();
  });

  it("DM /น้ำหนัก", async () => {
    await handleTextCommand(event("/น้ำหนัก 65.5"));
    expect(upsertWeight).toHaveBeenCalledWith(TEST_USER.id, 65.5);
  });

  it("DM /สรุปวันนี้", async () => {
    await handleTextCommand(event("/สรุปวันนี้"));
    const msgs = replyMessage.mock.calls[0][1] as Array<{ text?: string }>;
    expect(msgs[0].text).toContain("สรุปวันนี้");
  });

  it("DM /แอดมิน denied", async () => {
    isAdminUserId.mockResolvedValueOnce(false);
    await handleTextCommand(event("/แอดมิน"));
    const msgs = replyMessage.mock.calls[0][1] as Array<{ text?: string }>;
    expect(msgs[0].text).toContain("ไม่มีสิทธิ์");
  });

  it("DM /แอดมิน allowed", async () => {
    isAdminUserId.mockResolvedValueOnce(true);
    await handleTextCommand(event("/แอดมิน"));
    expect(replyMessage).toHaveBeenCalled();
  });
});
