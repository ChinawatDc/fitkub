export type AfterJobKind = "food" | "exercise" | "plan";

export async function runAfterJob(
  kind: AfterJobKind,
  id: string,
  fn: () => Promise<void>,
): Promise<void> {
  const started = Date.now();
  console.info("after.start", { kind, id });
  try {
    await fn();
    console.info("after.ok", { kind, id, ms: Date.now() - started });
  } catch (e) {
    console.error("after.fail", {
      kind,
      id,
      ms: Date.now() - started,
      error: e instanceof Error ? e.message : e,
    });
    throw e;
  }
}
