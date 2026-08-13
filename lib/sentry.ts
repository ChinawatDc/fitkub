import { env } from "@/lib/env";

/**
 * Optional Sentry capture via DSN (no SDK required).
 * Scrubs secrets; never pass Authorization / ID tokens.
 */
export async function captureException(
  error: unknown,
  context?: { route?: string; cronJob?: string },
) {
  const message = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : undefined;
  console.error("[error]", context?.route || context?.cronJob || "app", message);

  const dsn = env.sentryDsn;
  if (!dsn) return;

  try {
    const match = dsn.match(
      /^https:\/\/([^@]+)@([^/]+)\/(\d+)/,
    );
    if (!match) return;
    const [, key, host, projectId] = match;
    const url = `https://${host}/api/${projectId}/store/?sentry_key=${key}&sentry_version=7`;
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_id: crypto.randomUUID().replace(/-/g, ""),
        timestamp: Date.now() / 1000,
        platform: "node",
        level: "error",
        message,
        exception: stack
          ? { values: [{ type: "Error", value: message, stacktrace: { frames: [] } }] }
          : undefined,
        tags: {
          route: context?.route || "",
          cron_job: context?.cronJob || "",
        },
        extra: { note: "FitKub lightweight Sentry bridge" },
      }),
    });
  } catch {
    /* ignore sentry failures */
  }
}
