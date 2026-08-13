import { NextResponse } from "next/server";
import type { z } from "zod";
import { LineAuthError, lineAuthErrorResponse } from "@/lib/line/auth";
import { captureException } from "@/lib/sentry";

export async function apiErrorResponse(e: unknown, route: string) {
  if (e instanceof LineAuthError) return lineAuthErrorResponse(e);
  await captureException(e, { route });
  return NextResponse.json(
    { error: e instanceof Error ? e.message : "Internal error" },
    { status: 500 },
  );
}

export function zodErrorResponse(error: z.ZodError) {
  return NextResponse.json(
    { error: "Invalid body", details: error.flatten() },
    { status: 400 },
  );
}
