import { beforeEach, describe, expect, it, vi } from "vitest";
import { createChain, createMockDb } from "@/tests/mocks/db";
import { TEST_USER } from "@/tests/helpers/http";

const db = createMockDb();
const leaveGroup = vi.fn(async () => {});
const replyMessage = vi.fn(async () => null);
const pushMessage = vi.fn(async () => null);
const handleTextCommand = vi.fn(async () => {});
const processFoodImageJob = vi.fn(async () => {});

vi.mock("@/lib/db/client", () => ({ getDb: () => db }));
vi.mock("@/lib/line/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/line/client")>();
  return {
    ...actual,
    leaveGroup: (...a: unknown[]) => leaveGroup(...a),
    replyMessage: (...a: unknown[]) => replyMessage(...a),
    pushMessage: (...a: unknown[]) => pushMessage(...a),
    getGroupSummary: vi.fn(async () => ({ groupName: "G" })),
    downloadMessageContent: vi.fn(async () => Buffer.from("x")),
  };
});
vi.mock("@/lib/users", () => ({
  upsertUserByLineId: vi.fn(async () => TEST_USER),
}));
vi.mock("@/lib/line/text-commands", () => ({
  handleTextCommand: (...a: unknown[]) => handleTextCommand(...a),
}));
vi.mock("@/lib/food/process-image", () => ({
  processFoodImageJob: (...a: unknown[]) => processFoodImageJob(...a),
}));
vi.mock("@/lib/exercise/process-image", () => ({
  processExerciseImageJob: vi.fn(async () => {}),
}));
vi.mock("@/lib/line/image-intent", () => ({ consumeImageIntent: vi.fn(async () => null) }));
vi.mock("@/lib/line/after-log", () => ({ runAfterJob: vi.fn(async (_k, _id, fn: () => unknown) => fn()) }));
vi.mock("@/lib/tenant", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/tenant")>();
  return {
    ...actual,
    ensureUserInGroup: vi.fn(async () => {}),
    entitlementBlockReason: vi.fn(async () => null),
    listActiveGroupsForUser: vi.fn(async () => [{ groupId: "g1", plan: "plus" }]),
    exerciseUploadBlockReason: vi.fn(() => null),
  };
});
vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn(async () => {}) }));
vi.mock("@/lib/sentry", () => ({ captureException: vi.fn(async () => {}) }));
vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return { ...actual, after: (fn: () => unknown) => void Promise.resolve().then(() => fn()) };
});

import { expireUnverifiedGroups, handleLineEvents } from "@/lib/line/webhook-handlers";

describe("handleLineEvents", () => {
  beforeEach(() => {
    replyMessage.mockClear();
    leaveGroup.mockClear();
    db.query.lineGroups.findFirst.mockReset();
    db.query.lineGroups.findMany.mockReset();
    db.insert.mockImplementation(() => createChain([{ id: "g-db" }]) as never);
    db.update.mockImplementation(() => createChain([{ id: "g-db" }]) as never);
  });

  it("join creates pending group", async () => {
    db.query.lineGroups.findFirst.mockResolvedValue(null);
    await handleLineEvents([
      {
        type: "join",
        replyToken: "r",
        source: { groupId: "Cxxx", userId: "U1" },
      },
    ]);
    expect(db.insert).toHaveBeenCalled();
    expect(replyMessage).toHaveBeenCalled();
  });

  it("group image does not process vision", async () => {
    await handleLineEvents([
      {
        type: "message",
        replyToken: "r",
        source: { groupId: "Cxxx", userId: "U1" },
        message: { type: "image", id: "m1" },
      },
    ]);
    expect(processFoodImageJob).not.toHaveBeenCalled();
    const msgs = replyMessage.mock.calls[0][1] as Array<{ text?: string }>;
    expect(msgs[0].text).toContain("แชทส่วนตัว");
  });

  it("expireUnverifiedGroups leaves LINE", async () => {
    db.query.lineGroups.findMany.mockResolvedValue([
      { id: "g1", lineGroupId: "Cexp", status: "pending_verification" },
    ]);
    const out = await expireUnverifiedGroups();
    expect(leaveGroup).toHaveBeenCalledWith("Cexp");
    expect(out.left).toBe(1);
  });
});
