import { vi } from "vitest";

export function createChain(resolved: unknown = []) {
  const self: Record<string, unknown> = {};
  const passthrough = [
    "select",
    "from",
    "where",
    "orderBy",
    "limit",
    "offset",
    "innerJoin",
    "leftJoin",
    "groupBy",
    "insert",
    "values",
    "onConflictDoUpdate",
    "update",
    "set",
    "delete",
  ];
  for (const m of passthrough) {
    self[m] = () => self;
  }
  self.returning = async () => (Array.isArray(resolved) ? resolved : [resolved]);
  self.then = (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) =>
    Promise.resolve(resolved).then(resolve, reject);
  return self;
}

export function emptyQuery() {
  return {
    findFirst: vi.fn(async () => null),
    findMany: vi.fn(async () => []),
  };
}

export function createMockDb() {
  return {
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
      userImageIntents: emptyQuery(),
      weeklySummaries: emptyQuery(),
      habitLogs: emptyQuery(),
    },
    select: vi.fn(() => createChain([])),
    insert: vi.fn(() => createChain([{}])),
    update: vi.fn(() => createChain([{}])),
    delete: vi.fn(() => createChain([])),
  };
}

export type MockDb = ReturnType<typeof createMockDb>;
